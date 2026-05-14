import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CandidateService } from '../../services/candidate.service';
import { Candidate, candidats } from '../../models/candidate.model';
@Component({
  selector: 'app-gestion-candidat',
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-candidat.component.html',
  styleUrl: './gestion-candidat.component.scss'
})
export class GestionCandidatComponent {
  constructor(private candidateService: CandidateService) {}
  
  dateNaissance: string = '';
  searchTerm: string = '';
  
  form: Candidate = {
    nom: '',
    prenom: '',
    dateNaissance: '',
    dateInscription: '',
    telParent: '',
    tel: '',
    typePermis: 'B',
    adresse: '',
    moniteur: '',
    prix: 0,
    id: 0
  };

  candidats: Candidate[] = [...candidats];

  selectedCandidat: Candidate = {
    nom: '',
    prenom: '',
    dateNaissance: '',
    dateInscription: '',
    telParent: '',
    tel: '',
    typePermis: 'B',
    adresse: '',
    moniteur: '',
    prix: 0,
    id: 0
  };

  selectedIndex: number | null = null;

  isUnder18(): boolean {
    if (!this.form.dateNaissance) return false;
    const birthDate = new Date(this.form.dateNaissance);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      return age - 1 < 18;
    }
    return age < 18;
  }

  // Check if a specific candidate is under 18
  candidatIsUnder18(dateNaissance: string): boolean {
    if (!dateNaissance) return false;
    const birthDate = new Date(dateNaissance);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      return age - 1 < 18;
    }
    return age < 18;
  }

openEditModal(candidat: Candidate, index: number) {
  console.log('🔧 Opening edit modal for index:', index, candidat);
  this.selectedCandidat = { ...candidat };
  this.selectedIndex = index;
  console.log('selectedCandidat set to:', this.selectedCandidat);
  
  // Use Bootstrap Modal API directly (more reliable)
  setTimeout(() => {
    const modalElement = document.getElementById('modifyCandidatModal');
    if (modalElement) {
      const modal = new (window as any).bootstrap.Modal(modalElement);
      modal.show();
      console.log('✅ Modal opened successfully');
    } else {
      console.error('❌ Modal element not found');
    }
  }, 100);
}

updateCandidat() {
  if (this.selectedIndex !== null) {
    this.candidats[this.selectedIndex] = { ...this.selectedCandidat };
    // Force change detection if needed for some change-detection strategies
    this.candidats = [...this.candidats];

    // Keep selectedCandidat at updated values so that view model reflects changes immediately.
    // (optional) this.selectedCandidat = { ...this.candidats[this.selectedIndex] };

    this.closeModal('modifyCandidatModal');

    this.selectedIndex = null;
  }
}

openDeleteModal(candidat: Candidate, index: number) {
  console.log('Opening delete modal for:', candidat);
  this.selectedCandidat = candidat;
  this.selectedIndex = index;
  
  // Use Bootstrap Modal API directly
  setTimeout(() => {
    const modalElement = document.getElementById('deleteCandidatModal');
    if (modalElement) {
      const modal = new (window as any).bootstrap.Modal(modalElement);
      modal.show();
      console.log('✅ Delete modal opened successfully');
    } else {
      console.error('❌ Delete modal element not found');
    }
  }, 100);
}

deleteCandidat() {
  if (this.selectedIndex !== null) {
    this.candidats.splice(this.selectedIndex, 1);
    this.closeModal('deleteCandidatModal');
    this.selectedCandidat = {
      nom: '',
      prenom: '',
      dateNaissance: '',
      dateInscription: '',
      telParent: '',
      tel: '',
      typePermis: 'B',
      adresse: '',
      moniteur: '',
      prix: 0,
      id: 0
    };
    this.selectedIndex = null;
  }
}

  private closeModal(modalId: string): void {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) return;

    const bootstrapModal = (window as any).bootstrap?.Modal;
    if (!bootstrapModal) return;

    let modalInstance = bootstrapModal.getInstance(modalElement);
    if (!modalInstance) {
      modalInstance = new bootstrapModal(modalElement);
    }

    modalInstance.hide();
    const backdrop = document.querySelector('.modal-backdrop');
    if (backdrop && backdrop.parentElement) {
      backdrop.parentElement.removeChild(backdrop);
    }
    document.body.classList.remove('modal-open');
  }

  addCandidat() {
  const newCandidate = {
    ...this.form,
    id: this.candidats.length + 1 // id temporaire
  };

  // ✅ AJOUT IMMÉDIAT DANS LE TABLEAU
  this.candidats.push(newCandidate);
  this.candidats = [...this.candidats];
  this.closeModal('addEmployeModal');

  // appel API (optionnel)
  this.candidateService.createCandidate(this.form).subscribe({
    next: (id: number) => {
      newCandidate.id = id; // remplace l'id si backend ok
    },
    error: (err) => {
      console.error('Erreur lors de l’ajout du candidat :', err);
    }
  });

  // reset form
  this.form = {
    nom: '',
    prenom: '',
    dateNaissance: '',
    dateInscription: '',
    telParent: '',
    tel: '',
    typePermis: 'B',
    adresse: '',
    moniteur: '',
    prix: 0,
    id: 0
  };
}

viewCandidat(c: Candidate) {
  this.selectedCandidat = c;
}

getFilteredCandidats(): Candidate[] {
  if (!this.searchTerm.trim()) {
    return this.candidats;
  }
  
  const searchLower = this.searchTerm.toLowerCase();
  return this.candidats.filter(c => 
    c.nom.toLowerCase().includes(searchLower) || 
    c.prenom.toLowerCase().includes(searchLower)
  );
}
}