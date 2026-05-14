// FILE: planning.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../config/api.config';

@Injectable({
  providedIn: 'root',
})
export class PlanningService {

  private apiUrl = `${API_CONFIG.apiUrl}/planning`;

  constructor(private http: HttpClient) {}

  // Get all schedules (supports join if needed in future)
  getAll(options: string = ''): Observable<any> {
    const url = options ? `${this.apiUrl}${options}` : this.apiUrl;
    return this.http.get(url);
  }

  // Get schedules for one specific instructor
  getByInstructor(instructorId: number, options: string = ''): Observable<any> {
    const url = options 
      ? `${this.apiUrl}/${instructorId}${options}` 
      : `${this.apiUrl}/${instructorId}`;
    return this.http.get(url);
  }

  // Create a new schedule
  create(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  // Update a schedule
  update(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
  }

  // Delete a schedule
  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}