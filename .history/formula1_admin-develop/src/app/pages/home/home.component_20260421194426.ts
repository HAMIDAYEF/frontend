import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { forkJoin } from 'rxjs';

// Tes services
import { SessionService } from '../../services/session.service';
import { CandidateService } from '../../services/candidate.service';
import { InstructorService } from '../../services/instructor.service';
import { PlanningService } from '../../services/planning.service';
import { PaymentService } from '../../services/payment.service';
import { ExamService } from '../../services/exam.service';
@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {

  // --- Données d'affichage ---
  sessionsToday: any[] = [];
  examsToday: any[] = [];
  allCandidates: any[] = [];
  allInstructors: any[] = [];
  
  loading: boolean = true;

  // --- Formulaire Nouveau Candidat (Modal) ---
  form: any = {
    firstName: '',
    lastName: '',
    birthDate: '',
    registrationDate: new Date().toISOString().split('T')[0],
    phone: '',
    email: '',
    licenseType: 'B',
    bloodType: 'A+',
    address: '',
    totalPrice: 0
  };
  
  instructorName: string = ''; // Nom pour le datalist

  // --- Gestion Paiement Rapide ---
  newPayment: any = {
    candidate_id: null,
    amount: null,
    payment_time: new Date().toISOString().slice(0, 16)
  };
  searchCandidateText: string = '';
  showSuggestions: boolean = false;
  filteredCandidates: any[] = [];

  constructor(
    private sessionService: SessionService,
    private candidateService: CandidateService,
    private instructorService: InstructorService,
    private examService: ExamService,
    private paymentService: PaymentService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadInitialData();
  }

  /**
   * Charge les données filtrées sur la journée actuelle
   */
  loadInitialData(): void {
    this.loading = true;

    // Bornes de la journée (00:00:00 à 23:59:59)
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    // Construction de la chaîne de paramètres
    const dateFilters = `?startDate=${start.toISOString()}&endDate=${end.toISOString()}`;

    forkJoin({
      sessions: this.sessionService.getAll(dateFilters),
      exams: this.examService.getAll(dateFilters),
      candidates: this.candidateService.getAllCandidates(),
      instructors: this.instructorService.getAll()
    }).subscribe({
      next: (res) => {
        this.sessionsToday = res.sessions;
        this.examsToday = res.exams;
        this.allCandidates = res.candidates;
        this.allInstructors = res.instructors;
        this.loading = false;
      },
      error: (err) => {
        console.error("Erreur de chargement", err);
        this.loading = false;
      }
    });
  }

  // ================= GESTION CANDIDAT =================

  addCandidat(): void {
    // Trouver l'ID de l'instructeur via le nom complet saisi
    const selectedIns = this.allInstructors.find(
      ins => `${ins.firstName} ${ins.lastName}` === this.instructorName
    );
    
    const payload = {
      ...this.form,
      instructorId: selectedIns ? selectedIns.id : null
    };

    this.candidateService.createCandidate(payload).subscribe({
      next: () => {
        alert('Candidat ajouté avec succès !');
        this.resetCandidatForm();
        this.loadInitialData();
      },
      error: (err) => alert("Erreur : " + err.message)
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

  // ================= GESTION PAIEMENT =================

  onSearchCandidate(): void {
    if (this.searchCandidateText.length > 1) {
      this.showSuggestions = true;
      this.filteredCandidates = this.allCandidates.filter(c => 
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(this.searchCandidateText.toLowerCase())
      );
    } else {
      this.showSuggestions = false;
    }
  }

  selectCandidate(c: any): void {
    this.newPayment.candidate_id = c.id;
    this.searchCandidateText = `${c.firstName} ${c.lastName}`;
    this.showSuggestions = false;
  }

  savePaiement(): void {
    if (!this.newPayment.candidate_id || !this.newPayment.amount) {
      alert("Candidat ou montant manquant.");
      return;
    }

    this.paymentService.create(this.newPayment).subscribe({
      next: () => {
        alert('Encaissement réussi !');
        this.searchCandidateText = '';
        this.newPayment = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
        this.loadInitialData();
      },
      error: (err) => console.error(err)
    });
  }
}