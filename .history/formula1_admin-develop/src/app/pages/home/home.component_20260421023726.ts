import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';

// Import de tes services
import { PlanningService } from '../../services/planning.service';
import { CandidateService } from '../../services/candidate.service';
import { InstructorService } from '../../services/instructor.service';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './home.component.html'
})
export class HomeComponent implements OnInit {
  // Listes de référence chargées depuis la DB
  allCandidates: any[] = [];
  allInstructors: any[] = [];
  exams: any[] = [];
  isLoading: boolean = true;

  // Objets pour les formulaires (on stocke le nom pour l'UI)
  sessionForm: any = { candidate_name: '', instructor_name: '', start_time: '', end_time: '', type_session: 'Conduite' };
  paymentForm: any = { candidate_name: '', amount: null, payment_time: new Date().toISOString().slice(0, 16) };
  candidateForm: any = { firstName: '', lastName: '', phone: '', licenseType: 'B', totalPrice: 0 };

  constructor(
    private planningService: PlanningService,
    private candidateService: CandidateService,
    private instructorService: InstructorService,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  // Charge les candidats et moniteurs pour être sûr d'avoir les IDs à disposition
  loadData(): void {
    this.isLoading = true;
    forkJoin({
      candidates: this.candidateService.getAll(),
      instructors: this.instructorService.getAll(),
      exams: this.planningService.getAll('?type=Examen')
    }).subscribe({
      next: (res) => {
        this.allCandidates = res.candidates;
        this.allInstructors = res.instructors;
        this.exams = res.exams;
        this.isLoading = false;
      }
    });
  }

  // --- SAUVEGARDE SESSION (S'ASSURE DES IDS) ---
  saveSession(): void {
    const candidate = this.findCandidateByName(this.sessionForm.candidate_name);
    const instructor = this.findInstructorByName(this.sessionForm.instructor_name);

    if (!candidate || !instructor) return alert("Candidat ou Moniteur invalide");

    const payload = {
      candidate_id: candidate.id, // On récupère l'ID réel ici
      instructor_id: instructor.id, // On récupère l'ID réel ici
      start_time: this.sessionForm.start_time,
      end_time: this.sessionForm.end_time,
      type_session: this.sessionForm.type_session
    };

    this.planningService.create(payload).subscribe({
      next: () => { alert("Session enregistrée !"); this.loadData(); },
      error: (err) => console.error("Erreur Session", err)
    });
  }

  // --- SAUVEGARDE PAIEMENT (S'ASSURE DE L'ID) ---
  savePayment(): void {
    const candidate = this.findCandidateByName(this.paymentForm.candidate_name);
    
    if (!candidate) return alert("Candidat introuvable");

    const payload = {
      candidate_id: candidate.id, // ID récupéré depuis la liste
      amount: this.paymentForm.amount,
      payment_time: this.paymentForm.payment_time
    };

    this.paymentService.create(payload).subscribe({
      next: () => alert("Paiement enregistré !"),
      error: (err) => console.error("Erreur Paiement", err)
    });
  }

  // --- SAUVEGARDE CANDIDAT ---
  saveCandidate(): void {
    this.candidateService.create(this.candidateForm).subscribe({
      next: () => { alert("Candidat créé !"); this.loadData(); }
    });
  }

  // Fonctions d'aide pour trouver les objets par nom
  private findCandidateByName(name: string) {
    return this.allCandidates.find(c => `${c.firstName} ${c.lastName}` === name);
  }

  private findInstructorByName(name: string) {
    return this.allInstructors.find(i => `${i.firstName} ${i.lastName}` === name);
  }

  getDisplayName(p: any) { return `${p.firstName} ${p.lastName}`; }
}