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

  // Formulaire Candidat
  form: any = {
    firstName: '', lastName: '', birthDate: '',
    registrationDate: new Date().toISOString().split('T')[0],
    phone: '', email: '', licenseType: 'B', bloodType: 'A+',
    address: '', totalPrice: 0
  };
  instructorName: string = '';

  // Formulaire Paiement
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
    const now = new Date();
    
    // --- FILTRE SESSIONS (Aujourd'hui) ---
    const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const sessionFilters = `?startDate=${startToday.toISOString()}&endDate=${endToday.toISOString()}`;

    // --- FILTRE EXAMENS (Semaine : Dimanche à Samedi) ---
    const sunday = new Date(now);
    sunday.setDate(now.getDate() - now.getDay()); 
    const startWeek = new Date(sunday.getFullYear(), sunday.getMonth(), sunday.getDate(), 0, 0, 0);
    const saturday = new Date(startWeek);
    saturday.setDate(startWeek.getDate() + 6); 
    const endWeek = new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate(), 23, 59, 59);
    const examFilters = `?startDate=${startWeek.toISOString()}&endDate=${endWeek.toISOString()}`;

    forkJoin({
      sessions: this.sessionService.getAll(sessionFilters),
      exams: this.examService.getAll(examFilters),
      candidates: this.candidateService.getAllCandidates(),
      instructors: this.instructorService.getAll()
    }).subscribe({
      next: (res: any) => {
        // Correction de l'extraction des données selon votre backend
        this.sessionsToday = Array.isArray(res.sessions) ? res.sessions : (res.sessions.records || []);
        
        // Extraction spécifique pour les examens (objet records)
        if (res.exams && res.exams.records) {
          this.examsWeek = res.exams.records;
        } else {
          this.examsWeek = Array.isArray(res.exams) ? res.exams : [];
        }
        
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
    const selectedIns = this.allInstructors.find(ins => this.getDisplayName(ins).toLowerCase() === this.instructorName.toLowerCase());
    const payload = { ...this.form, instructorId: selectedIns ? selectedIns.id : null };

    this.candidateService.createCandidate(payload).subscribe({
      next: () => {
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
    const search = this.searchCandidateText.toLowerCase();
    this.showSuggestions = search.length > 1;
    this.filteredCandidates = this.allCandidates.filter(c => 
      this.getDisplayName(c).toLowerCase().includes(search)
    );
  }

  selectCandidate(c: any): void {
    this.newPayment.candidate_id = c.id;
    this.searchCandidateText = this.getDisplayName(c);
    this.showSuggestions = false;
  }

  savePaiement(): void {
    if (!this.newPayment.candidate_id) return;
    this.paymentService.create(this.newPayment).subscribe({
      next: () => {
        this.searchCandidateText = '';
        this.newPayment = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
        this.loadDashboardData();
      }
    });
  }
}