import { Component, OnInit, AfterViewInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { CommonModule } from '@angular/common';
import  Chart  from 'chart.js/auto';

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

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadDashboardData();
  }

  ngAfterViewInit() {}

  loadDashboardData() {
    const baseUrl = 'https://www.infinity-prod.com/beta/formula1/admin-api/records';

    forkJoin({
      candidates: this.http.get<any>(`${baseUrl}/candidate`, { withCredentials: true }),
      instructors: this.http.get<any>(`${baseUrl}/instructor`, { withCredentials: true }),
      session: this.http.get<any>(`${baseUrl}/session`, { withCredentials: true }),
      payments: this.http.get<any>(`${baseUrl}/payment`, { withCredentials: true }),
      exams: this.http.get<any>(`${baseUrl}/exam`, { withCredentials: true })
    }).subscribe({
      next: (res) => {

        this.sessionsCache = res.session.records || [];
        this.paymentsCache = res.payments.records || [];

        this.stats.candidates = res.candidates.records?.length || 0;
        this.stats.instructors = res.instructors.records?.length || 0;
        this.stats.sessionToday = this.sessionsCache.length;

        this.stats.totalRevenue = this.paymentsCache.reduce(
          (sum: number, p: any) => sum + Number(p.amount || 0),
          0
        );

        const exams = res.exams.records || [];

        const passed = exams.filter((e: any) => e.status === 'Réussi').length;
        const total = exams.filter((e: any) => e.status !== 'En attente').length;

        this.successRate = total
          ? Math.round((passed / total) * 100)
          : 0;

        this.buildChart();

        this.loading = false;
      }
    });
  }

  setChartMode(mode: 'weekly' | 'monthly') {
    this.chartMode = mode;
    this.buildChart();
  }

  buildChart() {

    if (this.chart) {
      this.chart.destroy();
    }

    let labels: string[] = [];
    let data: number[] = [];

    if (this.chartMode === 'weekly') {

      labels = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
      data = [0,0,0,0,0,0,0];

      this.sessionsCache.forEach((s: any) => {
        const day = new Date(s.start_time).getDay();
        data[day]++;
      });

    } else {

      labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      data = Array(12).fill(0);

      this.paymentsCache.forEach((p: any) => {
        const month = new Date(p.payment_time).getMonth();
        data[month] += Number(p.amount || 0);
      });
    }

    this.chart = new Chart('mainChart', {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: this.chartMode === 'weekly' ? 'Sessions' : 'Revenus (DA)',
          data: data
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false
      }
    });
  }
}