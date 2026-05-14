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

       // Recherchez cette partie dans votre fonction loadPayments()
this.payments = rawData.map((p: any) => {
  const candidate = p.candidate || {};
  // Calcul du reste à payer : Prix Total - Montant déjà payé
  const totalPrice = Number(candidate.totalPrice || candidate.prix || 0);
  const amountPaid = Number(p.amount || 0);
  
  return {
    ...p,
    candidateName: `${candidate.firstName || ''} ${candidate.lastName || ''}`,
    totalPrice: totalPrice,
    // AJOUTEZ OU MODIFIEZ CETTE LIGNE :
    reste: totalPrice - amountPaid , 
    displayDate: p.paymentTime || p.payment_time
  };
})
     
            // Debug pour voir exactement ce qui se passe
          
          .sort((a: any, b: any) => new Date(b.displayDate).getTime() - new Date(a.displayDate).getTime());
      },
      error: (err) => {
        console.error('❌ Erreur chargement paiements', err);
        this.payments = [];
      }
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

  // Recherche candidat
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

  selectCandidate(candidate: any): void {
    this.newPayment.candidateId = candidate.id;
    this.newPayment.candidateName = `${candidate.first_name || candidate.firstName} ${candidate.last_name || candidate.lastName}`.trim();
    this.searchCandidateText = this.newPayment.candidateName;
    this.showSuggestions = false;
    this.filteredCandidates = [];
  }

  savePaiement(): void {
    if (!this.newPayment.candidateId || this.newPayment.amount <= 0) {
      alert("Veuillez sélectionner un candidat et entrer un montant > 0");
      return;
    }
  const selectedC = this.allCandidates.find(c => c.id === this.newPayment.candidateId);
  // On récupère sa limite de prix (totalPrice ou prix selon votre API)
  const prixLimite = selectedC ? Number(selectedC.totalPrice || selectedC.prix) : 0;

  if (Number(this.newPayment.amount) > prixLimite) {
    alert(`Attention : Le montant saisi (${this.newPayment.amount} DA) est supérieur au prix total prévu pour ce candidat (${prixLimite} DA).`);
    return; // On arrête tout ici
  }
    const payload = {
      candidateId: this.newPayment.candidateId,
      amount: Number(this.newPayment.amount),
      paymentTime: this.newPayment.paymentTime || new Date().toISOString()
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
      id: p.id,
      candidateId: p.candidateId || p.candidate?.id,
      amount: Number(p.amount),
      payment_time: p.payment_time ? new Date(p.payment_time).toLocaleString('sv-SE').replace(' ', 'T').substring(0, 16) : '',
    // ------------------------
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