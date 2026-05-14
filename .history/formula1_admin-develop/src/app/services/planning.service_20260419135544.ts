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

  // Get all schedules
  getAll(options: string = ''): Observable<any> {
    const url = options ? `${this.apiUrl}${options}` : this.apiUrl;
    return this.http.get(url);
  }

  // Get schedules for one specific instructor
  getByInstructor(instructorId: number, options: string = ''): Observable<any> {
    let url = `${this.apiUrl}/${instructorId}`;

    if (options) {
      url += options.startsWith('?') ? options : `?${options}`;
    }

    return this.http.get(url);
  }

  create(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  update(id: number, data: any): Observable<any> {
    return this.http.put(`${this.apiUrl}/${id}`, data);
  }

  delete(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`);
  }
}