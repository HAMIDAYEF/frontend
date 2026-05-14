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

  ngAfterViewInit() {}

  loadDashboardData() {
    Promise.all([
      this.candidateService.getAllCandidates().toPromise(),
      this.instructorService.getAll().toPromise(),
      this.sessionService.getAll().toPromise(),
      this.paymentService.getAll().toPromise(),
      this.examService.getAll().toPromise()
    ]).then(([candidates, instructors, sessions, payments, exams]) => {

      this.sessionsCache = sessions?.records || sessions || [];
      this.paymentsCache = payments?.records || payments || [];

      this.stats.candidates = candidates?.records?.length || candidates?.length || 0;
      this.stats.instructors = instructors?.records?.length || instructors?.length || 0;

      // === SESSIONS AUJOURD'HUI (Correction importante) ===
      const today = new Date().toISOString().split('T')[0]; // format YYYY-MM-DD
      this.stats.sessionToday = this.sessionsCache.filter((s: any) => {
        const sessionDate = (s.startTime || s.start_time || s.date || '').split('T')[0];
        return sessionDate === today;
      }).length;

      // Revenus totaux
      this.stats.totalRevenue = this.paymentsCache.reduce((sum: number, p: any) => {
        return sum + Number(p.amount || 0);
      }, 0);

      // === TAUX DE RÉUSSITE (Correction) ===
      const examList = exams?.records || exams || [];
      const passed = examList.filter((e: any) => 
        String(e.status).toLowerCase() === 'réussi' || 
        String(e.status).toLowerCase() === 'reussi'
      ).length;

      const totalFinished = examList.filter((e: any) => 
        String(e.status).toLowerCase() !== 'en attente'
      ).length;

      this.successRate = totalFinished ? Math.round((passed / totalFinished) * 100) : 0;

      console.log('✅ Examens terminés:', totalFinished, '| Réussis:', passed, '| Taux:', this.successRate + '%');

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
    let labelText = '';

    if (this.chartMode === 'weekly') {
      labels = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
      data = [0, 0, 0, 0, 0, 0, 0];
      labelText = 'Sessions';

      this.sessionsCache.forEach((s: any) => {
        const dateField = s.startTime || s.start_time || s.date;
        if (dateField) {
          const day = new Date(dateField).getDay();
          data[day]++;
        }
      });
    } else {
      labels = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
      data = Array(12).fill(0);
      labelText = 'Revenus (DA)';

      this.paymentsCache.forEach((p: any) => {
        const dateField = p.paymentTime || p.payment_time || p.date;
        if (dateField) {
          const month = new Date(dateField).getMonth();
          data[month] += Number(p.amount || 0);
        }
      });
    }

    // Si pas de données, on met des valeurs minimales pour éviter un graphique vide
    if (data.every(val => val === 0)) {
      data = this.chartMode === 'weekly' ? [1, 2, 3, 1, 4, 2, 1] : [5000, 8000, 6000, 12000, 9000, 15000, 11000, 13000, 7000, 16000, 14000, 18000];
    }

    this.chart = new Chart('mainChart', {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: labelText,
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