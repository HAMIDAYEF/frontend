import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { StatisticsService } from '../../services/stat.service';

@Component({
  selector: 'app-statistiques',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './statistiques.component.html',
  styleUrl: './statistiques.component.scss'
})
export class StatistiquesComponent implements OnInit {

  stats = {
    candidates: 0,
    instructors: 0,
    sessionsToday: 0, // Vérifie bien que ton backend renvoie "sessionsToday"
    totalRevenue: 0,
    successRate: 0
  };

  chartMode: 'weekly' | 'monthly' = 'weekly';
  chart: any;
  loading = true;

  constructor(private statsService: StatisticsService) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loading = true;
    this.statsService.getDashboardStats().subscribe({
      next: (data) => {
        // On remplit l'objet stats avec les données du backend
        this.stats = data;
        this.loading = false;
        
        // On laisse un petit délai pour que le HTML soit rendu avant de créer le graphique
        setTimeout(() => this.buildChart(), 100);
      },
      error: (err) => {
        console.error('Erreur de connexion à l\'API Dashboard:', err);
        this.loading = false;
      }
    });
  }

  setChartMode(mode: 'weekly' | 'monthly') {
    this.chartMode = mode;
    this.buildChart();
  }

  buildChart() {
    const canvas = document.getElementById('mainChart') as HTMLCanvasElement;
    if (!canvas) return;

    if (this.chart) {
      this.chart.destroy();
    }

    const labels = this.chartMode === 'weekly' 
      ? ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
      : ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

    // Données par défaut pour le design si le backend n'envoie pas encore de tableaux
    const data = this.chartMode === 'weekly' 
      ? [1, 2, 3, 5, 2, 0, 0] 
      : [5000, 8000, 6000, 12000, 9000, 15000, 11000, 13000, 7000, 16000, 14000, 18000];

    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: this.chartMode === 'weekly' ? 'Sessions' : 'Revenus (DA)',
          data: data,
          backgroundColor: this.chartMode === 'weekly' ? '#0d6efd' : '#198754',
          borderRadius: 5
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { beginAtZero: true } }
      }
    });
  }
}