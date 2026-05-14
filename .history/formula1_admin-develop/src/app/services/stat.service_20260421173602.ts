import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class StatisticsService {
  // L'URL doit correspondre à la route définie dans ton backend Express
  private apiUrl = '`${API_CONFIG.apiUrl}/dashboard`'; // ← Assure-toi que cette URL est correcte

  constructor(private http: HttpClient) {}

  /**
   * Récupère l'objet global des statistiques (candidats, moniteurs, sessions du jour, etc.)
   */
  getDashboardStats(): Observable<any> {
    return this.http.get(`${this.apiUrl}`);
  }
}