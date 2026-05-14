// FILE: planning.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../config/api.config';

@Injectable({
  providedIn: 'root',
})
export class PlanningService {

  private apiUrl = `${API_CONFIG.apiUrl}/planning`;   // Base URL

  constructor(private http: HttpClient) {}

  // Get all schedules (when "Tous les moniteurs" is selected)
  getAll(): Observable<any> {
    return this.http.get(this.apiUrl);
  }

  // Get schedules for one specific instructor
  getByInstructor(instructorId: number): Observable<any> {
    return this.http.get(`${this.apiUrl}/${instructorId}`);
  }

  // Create a new schedule (time slot)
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