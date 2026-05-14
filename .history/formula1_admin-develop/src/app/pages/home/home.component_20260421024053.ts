import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

// Import de tes services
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
  // Ajout de candidate_name et instructor_name pour l'UI
  selectedSession: any = {
    candidate_name: '',
    instructor_name: '',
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

  loadInitialData(): void {
    this.isLoadingExams = true;

    forkJoin({
      exams: this.planningService.getAll('?week=current&type=Examen'),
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
        this.loadInitialData();
      },
      error: (err) => console.error(err)
    });
  }

  // ================= GESTION PLANNING =================

  saveSession(): void {
    // ÉTAPE CRUCIALE : Trouver les IDs réels avant d'envoyer au backend
    const candidate = this.allCandidates.find(c => 
      this.getDisplayName(c) === this.selectedSession.candidate_name
    );

    const instructor = this.allInstructors.find(i => 
      this.getDisplayName(i) === this.selectedSession.instructor_name
    );

    if (!candidate || !instructor) {
      alert("Veuillez sélectionner un candidat et un moniteur valides dans la liste.");
      return;
    }

    // Création du payload avec les IDs récupérés
    const payload = {
      candidate_id: candidate.id,
      instructor_id: instructor.id,
      start_time: this.selectedSession.start_time,
      end_time: this.selectedSession.end_time,
      type_session: this.selectedSession.type_session
    };

    this.planningService.create(payload).subscribe({
      next: () => {
        alert('Séance enregistrée !');
        this.loadInitialData();
        // Reset
        this.selectedSession = { candidate_name: '', instructor_name: '', start_time: '', end_time: '', type_session: 'Conduite' };
      },
      error: (err) => console.error("Erreur lors de l'enregistrement de la séance", err)
    });
  }

  // ================= GESTION PAIEMENT =================

  onSearchCandidate(): void {
    if (this.searchCandidateText.length > 1) {
      this.showSuggestions = true;
      this.filteredCandidates = this.allCandidates.filter(c => 
        (this.getDisplayName(c)).toLowerCase().includes(this.searchCandidateText.toLowerCase())
      );
    } else {
      this.showSuggestions = false;
    }
  }

  selectCandidate(c: any): void {
    this.newPayment.candidate_id = c.id;
    this.searchCandidateText = this.getDisplayName(c);
    this.showSuggestions = false;
  }

  savePaiement(): void {
    // Vérification de sécurité pour l'ID
    if (!this.newPayment.candidate_id || !this.newPayment.amount) {
      alert("Candidat non sélectionné ou montant manquant.");
      return;
    }

    this.paymentService.create(this.newPayment).subscribe({
      next: () => {
        alert('Paiement enregistré !');
        this.searchCandidateText = '';
        this.newPayment = { candidate_id: null, amount: null, payment_time: new Date().toISOString().slice(0, 16) };
        this.loadInitialData();
      },
      error: (err) => console.error("Erreur paiement", err)
    });
  }

  // Helper UI
  getDisplayName(person: any): string {
    return person ? `${person.firstName || person.first_name} ${person.lastName || person.last_name}` : '';
  }
}