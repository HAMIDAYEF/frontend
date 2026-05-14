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
    amount: 0,
    candidate_id: null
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
            const paidThisPayment = Number(p.amount) || 0;

            // Calculate remaining AFTER this specific payment
            const remaining = Math.max(0, totalPrice - paidThisPayment);

            return {
              ...p,
              candidate: candidate,
              totalPrice: totalPrice,
              remainingAmount: remaining,
              // Format date properly
              displayDate: p.payment_time || p.created_at || p.date
            };
          })
          .sort((a: any, b: any) => {
            const dateA = new Date(a.payment_time || a.created_at || a.date || 0);
            const dateB = new Date(b.payment_time || b.created_at || b.date || 0);
            return dateB.getTime() - dateA.getTime(); // Newest first
          });

        console.log('✅ Payments loaded with correct remaining:', this.payments);
      },
      error: (err) => {
        console.error('❌ Erreur de chargement des paiements', err);
        this.payments = [];
      }
    });
  }

  getCandidateDisplay(p: any): string {
    const candidate = p.candidate || p.candidate_id;
    if (candidate && typeof candidate === 'object') {
      const first = candidate.first_name || candidate.firstName || '';
      const last = candidate.last_name || candidate.lastName || '';
      return `${first} ${last}`.trim() || `Candidat #${p.candidate_id || 'N/A'}`;
    }
    return `Candidat #${p.candidate_id || 'N/A'}`;
  }

  get filteredPayments(): any[] {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) return this.payments;

    return this.payments.filter(p => {
      const name = this.getCandidateDisplay(p).toLowerCase();
      const idStr = p.id?.toString() || '';
      return name.includes(term) || idStr.includes(term);
    });
  }

  addPaiement(): void {
    const payload = {
      ...this.newPayment,
      payment_time: new Date().toISOString()
    };

    this.paymentService.create(payload).subscribe({
      next: () => {
        this.loadPayments();
        this.resetForm();
      },
      error: (err) => console.error('Create error:', err)
    });
  }

  editPaiement(p: any): void {
    this.isEditMode = true;
    this.newPayment = {
      ...p,
      candidate_id: typeof p.candidate === 'object' ? p.candidate.id : p.candidate_id
    };
  }

  updatePaiement(): void {
    if (!this.newPayment.id) return;

    const payload = { ...this.newPayment };
    if (typeof payload.candidate_id === 'object') {
      payload.candidate_id = payload.candidate_id.id;
    }

    this.paymentService.update(this.newPayment.id, payload).subscribe({
      next: () => {
        this.loadPayments();
        this.resetForm();
      },
      error: (err) => console.error('Update error:', err)
    });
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
      amount: 0, 
      candidate_id: null 
    };
    this.isEditMode = false;
  }
}