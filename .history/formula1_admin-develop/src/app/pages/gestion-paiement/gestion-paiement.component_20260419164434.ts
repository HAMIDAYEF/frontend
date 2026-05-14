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

  // Variables pour le modal
  isEditMode = false;
  paymentToDelete: any = null;

  newPayment: any = {
    candidate_id: null,
    amount: 0,
    payment_time: new Date().toISOString().slice(0, 16),
    candidateName: ''
  };

  // Variables pour la recherche de candidat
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

  // Charger tous les paiements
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
          .sort((a: any, b: any) => {
            const dateA = new Date(a.payment_time || a.created_at || a.date || 0);
            const dateB = new Date(b.payment_time || b.created_at || b.date || 0);
            return dateB.getTime() - dateA.getTime();
          });
      },
      error: (err) => {
        console.error('❌ Erreur chargement paiements', err);
        this.payments = [];
      }
    });
  }

  // Charger tous les candidats pour la recherche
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
    return `${first} ${last}`.trim() || `Candidat #${p.candidate_id || 'N/A'}`;
  }

  get filteredPayments(): any[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.payments;
    return this.payments.filter(p => 
      this.getCandidateDisplay(p).toLowerCase().includes(term)
    );
  }

  // ==================== RECHERCHE CANDIDAT ====================
  onSearchCandidate(): void {
    const term = this.searchCandidateText.toLowerCase().trim();
    this.showSuggestions = term.length > 1;

    if (term.length > 1) {
      this.filteredCandidates = this.allCandidates.filter(c => {
        const fullName = `${c.first_name || c.firstName || ''} ${c.last_name || c.lastName || ''}`.toLowerCase();
        return fullName.includes(term);
      });

      // Verifier si une selection exacte correspond
      const exactMatch = this.allCandidates.find(c => {
        const fullName = `${c.first_name || c.firstName || ''} ${c.last_name || c.lastName || ''}`.trim();
        return fullName.toLowerCase() === term;
      });

      if (exactMatch) {
        this.newPayment.candidate_id = exactMatch.id;
      }
    } else {
      this.filteredCandidates = [];
      this.newPayment.candidate_id = null;
    }
  }

  selectCandidate(candidate: any): void {
    this.newPayment.candidate_id = candidate.id;
    this.newPayment.candidateName = `${candidate.first_name || candidate.firstName} ${candidate.last_name || candidate.lastName}`.trim();
    this.searchCandidateText = this.newPayment.candidateName;
    this.showSuggestions = false;
    this.filteredCandidates = [];
  }

  // ==================== SAUVEGARDE (AJOUT + MODIF) ====================
  savePaiement(): void {
    if (!this.newPayment.candidate_id || this.newPayment.amount <= 0) {
      alert("Veuillez sélectionner un candidat et entrer un montant valide (> 0)");
      return;
    }

    const payload: any = {
      candidate_id: this.newPayment.candidate_id,
      amount: Number(this.newPayment.amount)
    };

    if (this.newPayment.payment_time) {
      payload.payment_time = this.newPayment.payment_time;
    }

    if (this.isEditMode && this.newPayment.id) {
      // Modification
      this.paymentService.update(this.newPayment.id, payload).subscribe({
        next: () => {
          this.loadPayments();
          this.resetForm();
        },
        error: (err) => console.error('Update error:', err)
      });
    } else {
      // Ajout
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
      candidate_id: p.candidate_id || (p.candidate?.id),
      amount: Number(p.amount),
      payment_time: p.payment_time ? new Date(p.payment_time).toISOString().slice(0, 16) : '',
      candidateName: this.getCandidateDisplay(p)
    };
    this.searchCandidateText = this.newPayment.candidateName;
  }

  deletePaiement(): void {
    if (this.paymentToDelete?.id) {
      this.paymentService.delete(this.paymentToDelete.id).subscribe({
        next: () => {
          this.loadPayments();
          this.paymentToDelete = null;
        },
        error: (err) => console.error('Delete error:', err)
      });
    }
  }

  selectToDelete(p: any): void {
    this.paymentToDelete = p;
  }

  resetForm(): void {
    this.newPayment = {
      candidate_id: null,
      amount: 0,
      payment_time: new Date().toISOString().slice(0, 16),
      candidateName: ''
    };
    this.searchCandidateText = '';
    this.showSuggestions = false;
    this.filteredCandidates = [];
    this.isEditMode = false;
  }

  // Getter pour obtenir le candidateId
  get candidateId(): any {
    return this.newPayment.candidate_id;
  }

  // Getter pour la liste des candidats formatée pour datalist
  get candidatesList(): any[] {
    return this.allCandidates.map(c => ({
      id: c.id,
      display: `${c.first_name || c.firstName || ''} ${c.last_name || c.lastName || ''}`.trim()
    }));
  }
}