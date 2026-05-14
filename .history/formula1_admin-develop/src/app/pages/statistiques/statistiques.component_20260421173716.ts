import { Component, OnInit } from '@angular/core';
import { StatisticsService } from '../../services/stat.service'; // Utilise ce nouveau service

@Component({
  selector: 'app-statistiques',
  templateUrl: './statistiques.component.html',
})
export class StatistiquesComponent implements OnInit {
  stats = {
    candidates: 0,
    instructors: 0,
    sessionsToday: 0,
    totalRevenue: 0,
    successRate: 0
  };

  constructor(private statsService: StatisticsService) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.statsService.getDashboardStats().subscribe({
      next: (data) => {
        // 'data' contient déjà toutes les valeurs calculées par Prisma
        this.stats = data; 
      },
      error: (err) => console.error('Erreur stats:', err)
    });
  }
}