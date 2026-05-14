import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { StatisticsService } from '../../services/stat.service';

@Component({
  selector: 'app-statistiques',
  standalone: true,
  imports: [CommonModule], // On importe seulement CommonModule ici
  templateUrl: './statistiques.component.html',
  styleUrl: './statistiques.component.scss'
})
export class StatistiquesComponent implements OnInit {

  // Structure exacte pour matcher ton HTML
  stats = {
    candidates: 0,
    instructors: 0,
    sessionsToday: 0,
    totalRevenue: 0,
    successRate: 0
  };

  chartMode: 'weekly' | 'monthly' = 'weekly';
  chart: any;
  loading: boolean = true;

  constructor(private statsService: StatisticsService) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  loadDashboardData() {
    this.loading = true;
    
    this.statsService.getDashboardStats().subscribe({
      next: (data) => {
        // On mappe les données du backend vers l'objet stats
        this.stats = data;
        
        // On construit le graphique après avoir reçu les données
        this.buildChart(); 
        this.loading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des statistiques', err);
        this.loading = false;
      }
    });
  }

  setChartMode(mode: 'weekly' | 'monthly') {
    this.chartMode = mode;
    this.buildChart();
  }

  buildChart() {
    // Si un graphique existe déjà, on le détruit avant de le recréer
    if (this.chart) {
      this.chart.destroy();
    }

    const labels = this.chartMode === 'weekly' 
      ? ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam']
      : ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

    // Données fictives pour le graphique (en attendant que ton backend renvoie des tableaux)
    const data = this.chartMode === 'weekly' 
      ? [1, 2, 5, 3, 4, 0, 0] 
      : [5000, 8500, 6200, 12000, 9000, 15000, 11000, 13000, 7000, 16000, 14000, 18000];

    const ctx = document.getElementById('mainChart') as HTMLCanvasElement;
    
    if (ctx) {
      this.chart = new Chart(ctx, {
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
          scales: {
            y: { beginAtZero: true }
          }
        }
      });
    }
  }
}