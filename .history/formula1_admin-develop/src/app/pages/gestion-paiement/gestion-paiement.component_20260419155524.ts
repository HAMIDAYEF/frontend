import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-gestion-paiement',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-paiement.component.html',
  styleUrl: './gestion-paiement.component.scss'
})
export class GestionPaiementComponent implements OnInit {

  payments: any[] = [];
  searchTerm: string = '';
  isEditMode = false;
  paymentToDelete: any = null;

  newPayment: any = {
    candidate_id: null,
    amount: 0,
    candidateName: ''   // Pour afficher le nom dans le modal
  };

  constructor(private paymentService: PaymentService) {}

  ngOnInit(): void {
    this.loadPayments();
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
              candidate: candidate,
              totalPrice: totalPrice,
              remainingAmount: Math.max(0, totalPrice - paidAmount),
              displayDate: p.payment_time || p.created_at || p.date || new Date()
            };
          })
          .sort((a: any, b: any) => {
            const dateA = new Date(a.payment_time || a.created_at || a.date || 0);
            const dateB = new Date(b.payment_time || b.created_at || b.date || 0);
            return dateB.getTime() - dateA.getTime(); // Du plus récent au plus ancien
          });
      },
      error: (err) => {
        console.error('❌ Erreur chargement paiements', err);
        this.payments = [];
      }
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

  // ====================== AJOUT / MODIFICATION ======================
  savePaiement(): void {
    if (!this.newPayment.candidate_id || this.newPayment.amount <= 0) {
      alert("Veuillez sélectionner un candidat et entrer un montant valide");
      return;
    }

    const payload = {
      candidate_id: this.newPayment.candidate_id,
      amount: Number(this.newPayment.amount)
    };

    if (this.isEditMode) {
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
      candidate_id: p.candidate_id || (p.candidate?.id),
      amount: p.amount,
      candidateName: this.getCandidateDisplay(p)
    };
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
      candidateName: ''
    };
    this.isEditMode = false;
  }
}