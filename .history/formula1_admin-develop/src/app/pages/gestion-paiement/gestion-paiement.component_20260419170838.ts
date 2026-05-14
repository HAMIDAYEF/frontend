import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaymentService } from '../../services/payment.service';
import { CandidateService } from '../../services/candidate.service';

@Component({
  selector: 'app-gestion-paiement',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-paiement.component.html',
  styleUrl: './gestion-paiement.component.scss'
})
export class GestionPaiementComponent implements OnInit {

  payments: any[] = [];
  allCandidates: any[] = [];
  searchTerm: string = '';

  isEditMode = false;
  paymentToDelete: any = null;

  newPayment: any = {
    candidateId: null,
    amount: 0,
    payment_time: new Date().toISOString().slice(0, 16),
    candidateName: ''
  };

  // Recherche candidat
  searchCandidateText: string = '';
  showSuggestions = false;
  filteredCandidates: any[] = [];

  constructor(
    private paymentService: PaymentService,
    private candidateService: CandidateService
  ) {}

  ngOnInit(): void {
    this.loadPayments();
    this.loadAllCandidates();
  }

  loadPayments(): void {
    const joinParams = '?join=candidate&include=payment.*,candidate.first_name,candidate.last_name,candidate.prix';

    this.paymentService.getAll(joinParams).subscribe({
      next: (response: any) => {
        let rawData = Array.isArray(response) ? response : (response.records || []);
        this.payments = rawData
          .map((p: any) => {
            const candidate = p.candidate || {};
            const totalPrice = Number(candidate.prix) || 0;
            const paidAmount = Number(p.amount) || 0;

            return {
              ...p,
              candidate,
              totalPrice,
              remainingAmount: Math.max(0, totalPrice - paidAmount),
              displayDate: p.payment_time || p.created_at || p.date || new Date()
            };
          })
          .sort((a: any, b: any) => new Date(b.displayDate || b.payment_time).getTime() - new Date(a.displayDate || a.payment_time).getTime());
      },
      error: (err) => console.error('❌ Erreur chargement paiements', err)
    });
  }

  loadAllCandidates(): void {
    this.candidateService.getAllCandidates().subscribe({
      next: (response: any) => {
        this.allCandidates = Array.isArray(response) ? response : (response.records || []);
      },
      error: (err) => console.error('❌ Erreur chargement candidats', err)
    });
  }

  getCandidateDisplay(p: any): string {
    const c = p.candidate || {};
    const first = c.first_name || c.firstName || '';
    const last = c.last_name || c.lastName || '';
    return `${first} ${last}`.trim() || `Candidat #${p.candidateId || 'N/A'}`;
  }

  get filteredPayments(): any[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.payments;
    return this.payments.filter(p => this.getCandidateDisplay(p).toLowerCase().includes(term));
  }

  // ====================== RECHERCHE CANDIDAT ======================
  onSearchCandidate(): void {
    const term = this.searchCandidateText.toLowerCase().trim();
    this.showSuggestions = term.length > 1;

    if (term.length > 1) {
      this.filteredCandidates = this.allCandidates.filter(c => {
        const fullName = `${c.first_name || c.firstName || ''} ${c.last_name || c.lastName || ''}`.toLowerCase();
        return fullName.includes(term);
      });
    } else {
      this.filteredCandidates = [];
    }
  }

  // ====================== SÉLECTION CANDIDAT ======================
  selectCandidate(candidate: any): void {
    if (!candidate || !candidate.id) {
      console.error("Candidat invalide sélectionné");
      return;
    }

    this.newPayment.candidateId = candidate.id;           // ← C'est ici que ça doit se remplir
    this.newPayment.candidateName = `${candidate.first_name || candidate.firstName || ''} ${candidate.last_name || candidate.lastName || ''}`.trim();
    
    this.searchCandidateText = this.newPayment.candidateName;
    this.showSuggestions = false;
    this.filteredCandidates = [];

    console.log('✅ Candidat sélectionné → ID:', this.newPayment.candidateId); // Pour debug
  }

  // ====================== SAUVEGARDE ======================
  savePaiement(): void {
    console.log('Payload avant envoi:', this.newPayment);   // ← Debug important

    if (!this.newPayment.candidateId) {
      alert("Veuillez sélectionner un candidat");
      return;
    }
    if (this.newPayment.amount <= 0) {
      alert("Le montant doit être supérieur à 0");
      return;
    }

    const payload = {
      candidateId: this.newPayment.candidateId,
      amount: Number(this.newPayment.amount),
      paymentTime: this.newPayment.payment_time || new Date().toISOString()
    };

    console.log('Payload envoyé au backend:', payload);

    if (this.isEditMode && this.newPayment.id) {
      this.paymentService.update(this.newPayment.id, payload).subscribe({
        next: () => {
          this.loadPayments();
          this.resetForm();
        },
        error: (err) => console.error('Update error:', err)
      });
    } else {
      this.paymentService.create(payload).subscribe({
        next: () => {
          this.loadPayments();
          this.resetForm();
        },
        error: (err) => console.error('Create error:', err)
      });
    }
  }

  editPaiement(p: any): void {
    this.isEditMode = true;
    this.newPayment = {
      id: p.id,
      candidateId: p.candidateId || p.candidate?.id || p.candidate_id,
      amount: Number(p.amount),
      payment_time: p.payment_time ? new Date(p.payment_time).toISOString().slice(0, 16) : '',
      candidateName: this.getCandidateDisplay(p)
    };
    this.searchCandidateText = this.newPayment.candidateName;
  }

  deletePaiement(): void {
    if (this.paymentToDelete?.id) {
      this.paymentService.delete(this.paymentToDelete.id).subscribe({
        next: () => { this.loadPayments(); this.paymentToDelete = null; },
        error: (err) => console.error('Delete error:', err)
      });
    }
  }

  selectToDelete(p: any): void {
    this.paymentToDelete = p;
  }

  resetForm(): void {
    this.newPayment = {
      candidateId: null,
      amount: 0,
      payment_time: new Date().toISOString().slice(0, 16),
      candidateName: ''
    };
    this.searchCandidateText = '';
    this.showSuggestions = false;
    this.filteredCandidates = [];
    this.isEditMode = false;
  }
}