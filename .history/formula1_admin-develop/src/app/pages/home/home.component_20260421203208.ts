import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { SessionService } from '../../services/session.service';
import { CandidateService } from '../../services/candidate.service';
import { InstructorService } from '../../services/instructor.service';
import { ExamService } from '../../services/exam.service';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {

  sessionsToday: any[] = [];
  examsWeek: any[] = []; 
  allCandidates: any[] = [];
  allInstructors: any[] = [];
  loading: boolean = true;

  form: any = {
    firstName: '', lastName: '', birthDate: '',
    registrationDate: new Date().toISOString().split('T')[0],
    phone: '', email: '', licenseType: 'B', bloodType: 'A+',
    address: '', totalPrice: 0
  };
  instructorName: string = '';

  newPayment: any = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
  searchCandidateText: string = '';
  showSuggestions: boolean = false;
  filteredCandidates: any[] = [];

  constructor(
    private sessionService: SessionService,
    private candidateService: CandidateService,
    private instructorService: InstructorService,
   private examService: ExamService,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    this.loadDashboardData();
  }

  loadDashboardData(): void {
    this.loading = true;

    // --- SESSIONS : AUJOURD'HUI ---
    const now = new Date();
    const startToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0));
    const endToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59));
    const sessionFilters = `?startDate=${startToday.toISOString()}&endDate=${endToday.toISOString()}`;

    // --- EXAMENS : SEMAINE (Dimanche à Samedi) ---
    const sunday = new Date(now);
    sunday.setDate(now.getDate() - now.getDay()); // Recule au dimanche
    const startWeek = new Date(Date.UTC(sunday.getFullYear(), sunday.getMonth(), sunday.getDate(), 0, 0, 0));
    
    const saturday = new Date(startWeek);
    saturday.setDate(startWeek.getDate() + 6); // Avance au samedi
    const endWeek = new Date(Date.UTC(saturday.getFullYear(), saturday.getMonth(), saturday.getDate(), 23, 59, 59));
    
    const examFilters = `?startDate=${startWeek.toISOString()}&endDate=${endWeek.toISOString()}`;

    forkJoin({
      sessions: this.sessionService.getAll(sessionFilters),
      exams: this.examService.getAll(examFilters),
      candidates: this.candidateService.getAllCandidates(),
      instructors: this.instructorService.getAll()
    }).subscribe({
      next: (res) => {
        this.sessionsToday = res.sessions;
        this.examsWeek = res.exams;
        this.allCandidates = res.candidates;
        this.allInstructors = res.instructors;
        this.loading = false;
      },
      error: (err) => {
        console.error("Erreur Dashboard:", err);
        this.loading = false;
      }
    });
  }

  getDisplayName(person: any): string {
    return person ? `${person.firstName} ${person.lastName}` : '';
  }

  addCandidat(): void {
    const selectedIns = this.allInstructors.find(ins => this.getDisplayName(ins) === this.instructorName);
    const payload = { ...this.form, instructorId: selectedIns ? selectedIns.id : null };

    this.candidateService.createCandidate(payload).subscribe({
      next: () => {
        alert('Candidat ajouté !');
        this.resetCandidatForm();
        this.loadDashboardData();
      }
    });
  }

  resetCandidatForm(): void {
    this.form = {
      firstName: '', lastName: '', birthDate: '',
      registrationDate: new Date().toISOString().split('T')[0],
      phone: '', email: '', licenseType: 'B', bloodType: 'A+',
      address: '', totalPrice: 0
    };
    this.instructorName = '';
  }

  onSearchCandidate(): void {
    this.showSuggestions = this.searchCandidateText.length > 1;
    this.filteredCandidates = this.allCandidates.filter(c => 
      this.getDisplayName(c).toLowerCase().includes(this.searchCandidateText.toLowerCase())
    );
  }

  selectCandidate(c: any): void {
    this.newPayment.candidate_id = c.id;
    this.searchCandidateText = this.getDisplayName(c);
    this.showSuggestions = false;
  }

  savePaiement(): void {
    this.paymentService.create(this.newPayment).subscribe({
      next: () => {
        alert('Paiement reçu !');
        this.searchCandidateText = '';
        this.newPayment = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
        this.loadDashboardData();
      }
    });
  }
}