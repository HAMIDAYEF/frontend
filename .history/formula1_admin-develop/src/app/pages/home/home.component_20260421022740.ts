import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

// Import de tes services (ajuste les chemins selon ton projet)
import { PlanningService } from '../../services/planning.service';
import { CandidateService } from '../../services/candidate.service';
import { InstructorService } from '../../services/instructor.service';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {

  // --- États de l'interface ---
  isLoadingExams: boolean = true;
  isEditMode: boolean = false;
  showSuggestions: boolean = false;

  // --- Données issues des Services ---
  exams: any[] = [];
  allCandidates: any[] = [];
  allInstructors: any[] = [];
  filteredCandidates: any[] = [];

  // --- Modèles de formulaires ---
  // 1. Candidat
  form: any = {
    firstName: '', lastName: '', birthDate: '',
    registrationDate: new Date().toISOString().split('T')[0],
    phone: '', email: '', licenseType: 'B', bloodType: 'A+',
    address: '', totalPrice: 0, instructorId: null
  };

  // 2. Séance (Planning)
  selectedSession: any = {
    candidate_id: null,
    instructor_id: null,
    start_time: '',
    end_time: '',
    type_session: 'Conduite'
  };

  // 3. Paiement
  newPayment: any = {
    candidate_id: null,
    amount: null,
    payment_time: new Date().toISOString().slice(0, 16)
  };

  // Champs de recherche (UI uniquement)
  searchCandidateText: string = '';
  instructorName: string = '';
  sessionTypes = [
    { label: 'Conduite', value: 'Conduite' },
    { label: 'Code', value: 'Code' },
    { label: 'Examen', value: 'Examen' }
  ];

  constructor(
    private planningService: PlanningService,
    private candidateService: CandidateService,
    private instructorService: InstructorService,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    this.loadInitialData();
  }

  /**
   * Charge toutes les données nécessaires au démarrage
   */
  loadInitialData(): void {
    this.isLoadingExams = true;

    // On récupère tout en parallèle (Examens, Candidats, Moniteurs)
    forkJoin({
      exams: this.planningService.getAll('?week=current&type=Examen'), // Exemple de filtre
      candidates: this.candidateService.getAllCandidates(),
      instructors: this.instructorService.getAll()
    }).subscribe({
      next: (res) => {
        this.exams = res.exams;
        this.allCandidates = res.candidates;
        this.allInstructors = res.instructors;
        this.isLoadingExams = false;
      },
      error: (err) => {
        console.error("Erreur lors du chargement des données", err);
        this.isLoadingExams = false;
      }
    });
  }

  // ================= GESTION CANDIDAT =================

  addCandidat(): void {
    this.candidateService.createCandidate(this.form).subscribe({
      next: (res) => {
        alert('Candidat ajouté avec succès !');
        this.loadInitialData(); // Rafraîchir la liste
      },
      error: (err) => console.error(err)
    });
  }

  // ================= GESTION PLANNING =================

  saveSession(): void {
    this.planningService.create(this.selectedSession).subscribe({
      next: () => {
        alert('Séance enregistrée !');
        this.loadInitialData();
      },
      error: (err) => console.error(err)
    });
  }

  // ================= GESTION PAIEMENT =================

  onSearchCandidate(): void {
    if (this.searchCandidateText.length > 1) {
      this.showSuggestions = true;
      this.filteredCandidates = this.allCandidates.filter(c => 
        (`${c.firstName} ${c.lastName}`).toLowerCase().includes(this.searchCandidateText.toLowerCase())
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
    if (!this.newPayment.candidate_id || !this.newPayment.amount) return;

    this.paymentService.create(this.newPayment).subscribe({
      next: () => {
        alert('Paiement enregistré !');
        this.searchCandidateText = '';
        this.newPayment = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
      },
      error: (err) => console.error(err)
    });
  }

  // Helper UI
  getDisplayName(person: any): string {
    return person ? `${person.firstName} ${person.lastName}` : '';
  }
}