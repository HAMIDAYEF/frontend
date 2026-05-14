import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { CandidateService } from '../../services/candidate.service';
import { InstructorService } from '../../services/instructor.service';
import { PaymentService } from '../../services/payment.service';
import { SessionService } from '../../services/session.service';
import { ExamService } from '../../services/exam.service';

@Component({
  selector: 'app-statistiques',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './statistiques.component.html',
  styleUrl: './statistiques.component.scss'
})
export class StatistiquesComponent implements OnInit, AfterViewInit {

  stats = {
    candidates: 0,
    instructors: 0,
    sessionToday: 0,
    totalRevenue: 0
  };

  successRate = 0;
  chartMode: 'weekly' | 'monthly' = 'weekly';

  sessionsCache: any[] = [];
  paymentsCache: any[] = [];

  chart: any;
  loading = true;

  constructor(
    private candidateService: CandidateService,
    private instructorService: InstructorService,
    private paymentService: PaymentService,
    private sessionService: SessionService,
    private examService: ExamService
  ) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  ngAfterViewInit() {
    // Le graphique sera créé après le chargement des données
  }

  loadDashboardData() {
    // Chargement parallèle avec tes services locaux
    Promise.all([
      this.candidateService.getAllCandidates().toPromise(),
      this.instructorService.getAll().toPromise(),
      this.sessionService.getAll().toPromise(),     // ou getTodaySessions() si tu as cette méthode
      this.paymentService.getAll().toPromise(),
      this.examService.getAll().toPromise()
    ]).then(([candidatesRes, instructorsRes, sessionsRes, paymentsRes, examsRes]) => {

      this.sessionsCache = sessionsRes?.records || sessionsRes || [];
      this.paymentsCache = paymentsRes?.records || paymentsRes || [];

      this.stats.candidates = candidatesRes?.records?.length || candidatesRes?.length || 0;
      this.stats.instructors = instructorsRes?.records?.length || instructorsRes?.length || 0;
      this.stats.sessionToday = this.sessionsCache.length;

      // Calcul des revenus totaux
      this.stats.totalRevenue = this.paymentsCache.reduce((sum: number, p: any) => {
        return sum + Number(p.amount || 0);
      }, 0);

      // Taux de réussite
      const exams = examsRes?.records || examsRes || [];
      const passed = exams.filter((e: any) => e.status === 'Réussi' || e.status === 'réussi').length;
      const total = exams.filter((e: any) => e.status !== 'En attente').length;

      this.successRate = total ? Math.round((passed / total) * 100) : 0;

      this.buildChart();
      this.loading = false;

    }).catch(err => {
      console.error('Erreur chargement statistiques', err);
      this.loading = false;
    });
  }

  setChartMode(mode: 'weekly' | 'monthly') {
    this.chartMode = mode;
    this.buildChart();
  }

  buildChart() {
    if (this.chart) this.chart.destroy();

    let labels: string[] = [];
    let data: number[] = [];

    if (this.chartMode === 'weekly') {
      labels = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
      data = [0, 0, 0, 0, 0, 0, 0];

      this.sessionsCache.forEach((s: any) => {
        const day = new Date(s.startTime || s.start_time).getDay();
        data[day]++;
      });
    } else {
      labels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
      data = Array(12).fill(0);

      this.paymentsCache.forEach((p: any) => {
        const month = new Date(p.paymentTime || p.payment_time).getMonth();
        data[month] += Number(p.amount || 0);
      });
    }

    this.chart = new Chart('mainChart', {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: this.chartMode === 'weekly' ? 'Sessions' : 'Revenus (DA)',
          data: data,
          backgroundColor: this.chartMode === 'weekly' ? '#0d6efd' : '#198754',
          borderColor: this.chartMode === 'weekly' ? '#0d6efd' : '#198754',
          borderWidth: 1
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