import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaymentService } from '../../services/payment.service';
import { Payment } from '../../models/payment.model';
import { Candidate } from '../../models/candidate.model';

interface CandidateAPI {
  id: number;
  first_name: string;
  last_name: string;
}

@Component({
  selector: 'app-gestion-paiement',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-paiement.component.html',
  styleUrl: './gestion-paiement.component.scss'
})
export class GestionPaiementComponent implements OnInit {
  payments: Payment[] = [];
  searchTerm: string = '';
  isEditMode = false;
  paymentToDelete: Payment | null = null;

  newPayment: any = {
    amount: 0,
    payment_method: 'Espèces',
    candidate_id: null
  };

  constructor(private paymentService: PaymentService) {}

  ngOnInit(): void {
    this.loadPayments();
  }

  loadPayments(): void {
    const joinParams = '?join=candidate&include=payment.*,candidate.first_name,candidate.last_name';

    this.paymentService.getAll(joinParams).subscribe({
      next: (data: any[]) => {
        this.payments = data.map(p => ({
          ...p,
          candidate_id: this.mapCandidate(p.candidate_id)
        }));
      },
      error: (err) => console.error('Erreur de chargement des paiements', err)
    });
  }

  // Updated mapping - matches new Candidate interface (no telParent)
   mapCandidate(candidate: number | CandidateAPI): number | Candidate {
    if (candidate && typeof candidate === 'object') {
      return {
        id: candidate.id,
        nom: candidate.first_name || '',        // Backend → Frontend French
        prenom: candidate.last_name || '',
        email: '',
        dateNaissance: '',
        dateInscription: '',
        tel: '',
        typePermis: '',
        adresse: '',
        moniteurId: 0,
        prix: 0,
        bloodType: 'O+',
        drivingSchoolId: 1
      } as Candidate;
    }
    return candidate as number;
  }
  formatMySQLDate(date: Date): string {
    const pad = (n: number) => n < 10 ? '0' + n : n;
    return date.getFullYear() + '-' +
      pad(date.getMonth() + 1) + '-' +
      pad(date.getDate()) + ' ' +
      pad(date.getHours()) + ':' +
      pad(date.getMinutes()) + ':' +
      pad(date.getSeconds());
  }

  getCandidateDisplay(p: Payment): string {
    if (p.candidate_id && typeof p.candidate_id === 'object') {
      const c = p.candidate_id as Candidate;
      return `${c.firstName} ${c.lastName}`;
    }
    return `Candidat #${p.candidate_id}`;
  }

  get filteredPayments(): Payment[] {
    return this.payments.filter(p => {
      const displayName = this.getCandidateDisplay(p).toLowerCase();
      const idSearch = p.id?.toString() || '';
      return displayName.includes(this.searchTerm.toLowerCase()) || 
             idSearch.includes(this.searchTerm);
    });
  }

  addPaiement(): void {
    const now = new Date();
    const payload = { 
      ...this.newPayment, 
      payment_time: this.formatMySQLDate(now),
      created_at: this.formatMySQLDate(now),
      created_by: 1 
    };

    this.paymentService.create(payload).subscribe(() => {
      this.loadPayments();
      this.resetForm();
    });
  }

  editPaiement(p: Payment): void {
    this.isEditMode = true;
    this.newPayment = { 
      ...p,
      candidate_id: typeof p.candidate_id === 'object' ? p.candidate_id.id : p.candidate_id
    };
  }

  updatePaiement(): void {
    if (this.newPayment.id) {
      const payload = { ...this.newPayment };
      if (typeof payload.candidate_id === 'object') {
        payload.candidate_id = payload.candidate_id.id;
      }

      this.paymentService.update(this.newPayment.id, payload).subscribe(() => {
        this.loadPayments();
        this.resetForm();
      });
    }
  }

  deletePaiement(): void {
    if (this.paymentToDelete) {
      this.paymentService.delete(this.paymentToDelete.id).subscribe(() => {
        this.loadPayments();
        this.paymentToDelete = null;
      });
    }
  }

  selectToDelete(p: Payment): void {
    this.paymentToDelete = p;
  }

  resetForm(): void {
    this.newPayment = { amount: 0, payment_method: 'Espèces', candidate_id: null };
    this.isEditMode = false;
  }
}