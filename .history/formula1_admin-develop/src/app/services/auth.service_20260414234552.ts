// FILE: auth.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, catchError, map, Observable, of, switchMap, tap } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = API_CONFIG.apiUrl;   // Should be 'http://localhost:3400/api'

  private currentUserSubject = new BehaviorSubject<any | undefined>(undefined);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<any> {   // Changed username → email
    const payload = {
      email: email,        // Backend expects "email", not "username"
      password: password,
    };

    return this.http
      .post(`${this.apiUrl}/auth/login`, payload, {   // Added /auth/
        withCredentials: true,
        headers: {
          'Content-Type': 'application/json',
        },
      })
      .pipe(
        switchMap(() => this.getCurrentUser())
      );
  }

  getCurrentUser(): Observable<any> {
    return this.http
      .get(`${this.apiUrl}/auth/me`, {   // Added /auth/
        withCredentials: true,
      })
      .pipe(
        tap((user: any) => {
          this.currentUserSubject.next(user);
        }),
        catchError(() => {
          this.currentUserSubject.next(null);
          return of(null);
        })
      );
  }

  isAuthenticated(): Observable<boolean> {
    return this.currentUser$.pipe(map((user) => !!user));
  }

  logout(): Observable<any> {
    return this.http
      .post(`${this.apiUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => this.currentUserSubject.next(null))
      );
  }
}