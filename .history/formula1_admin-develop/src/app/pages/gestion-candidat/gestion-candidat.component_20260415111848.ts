import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CandidateService } from '../../services/candidate.service';
import { Candidate } from '../../models/candidate.model';

@Component({
  selector: 'app-gestion-candidat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-candidat.component.html',
  styleUrls: ['./gestion-candidat.component.scss']
})
export class GestionCandidatComponent implements OnInit {
  constructor(private candidateService: CandidateService) {}

  candidats: Candidate[] = [];
  searchTerm: string = '';
  totalItems: number = 0;

  form: Candidate = this.getEmptyCandidate();
  selectedCandidat: Candidate | null = null;;
  selectedIndex: number | null = null;

  ngOnInit(): void {
    this.loadCandidates();
  }

  private getEmptyCandidate(): Candidate {
    return { 
      id : 0,
     nom: '',
  prenom: '',
  email: '',
  dateNaissance: '',
  dateInscription: '',
   telParent: '',
  tel: '',
  typePermis: 'B',
  adresse: '',
  moniteurId: 0,
  prix: 0
  ,drivingSchoolId :1,
  bloodType:'A+',
    };
  }

 loadCandidates(): void {
  this.candidateService.getAllCandidates().subscribe({
    next: (response: any) => {
      console.log('Réponse brute du serveur :', response);

      // ✅ AJOUTE "response.records" ICI
      const rawData = response.records || response.results || response.data || (Array.isArray(response) ? response : []);

      this.candidats = rawData.map((item: any) => ({
        id: item.id || 0,
        nom: item.last_name || '',
        prenom: item.first_name || '',
        email: item.email || '',
        dateNaissance: item.birth_date || '',
        dateInscription: item.registration_date || '',
        telParent: item.parent_phone || '',
        tel: item.phone || '',
        typePermis: item.license_type || 'B',
        adresse: item.address || '',
        moniteurId: item.instructor_id || 0,
        prix: item.total_price || 0,
        bloodType: item.blood_type || '',
        drivingSchoolId: item.driving_school_id || 1
      }));

      this.totalItems = response.count || this.candidats.length;
      console.log('Candidats mappés avec succès :', this.candidats);
    },
    error: (err) => {
      console.error('Erreur de chargement :', err);
      this.candidats = [];
    }
  });
}
addCandidat(): void {
  const candidatePayload = {
    firstName: this.form.prenom.trim(), // Correspond à ton backend
    lastName: this.form.nom.trim(),    // Correspond à ton backend
    birthDate: this.form.dateNaissance,
    email: this.form.email || `candidat.${Date.now()}@test.com`,
    phone: this.form.tel,
    licenseType: this.form.typePermis,
    address: this.form.adresse || "Alger",
    bloodType: this.form.bloodType, 
    registrationDate: this.form.dateInscription,
    totalPrice: Number(this.form.prix) || 0, // Backend attend un Number
    instructorId: 1, // Sera converti en Number par ton backend
    drivingSchoolId: 1
  };

  this.candidateService.createCandidate(candidatePayload as any).subscribe({
    next: () => {
      alert('Candidat ajouté avec succès !');
      this.loadCandidates();
    },
    error: (err) => console.error("Erreur détaillée :", err.error)
  });
}
  viewCandidat(c: Candidate): void {
    this.selectedCandidat = { ...c };
  }

 openEditModal(candidat: Candidate, index: number): void {
  this.form = { ...candidat }; // 🔥 IMPORTANT
  this.selectedCandidat = { ...candidat };
  this.selectedIndex = index;
}

 updateCandidat(): void {
  if (!this.form.id) {
    alert('ID manquant');
    return;
  }

  const candidatePayload = {
    first_name: this.form.prenom,
    last_name: this.form.nom,
    birth_date: this.form.dateNaissance,
    email: this.form.email,
    phone: this.form.tel,
    license_type: this.form.typePermis,
    address: this.form.adresse,
    blood_type: this.form.bloodType,
    registration_date: this.form.dateInscription,
    total_price: this.form.prix,
    instructor_id: this.form.moniteurId,
    driving_school_id: this.form.drivingSchoolId
  };

  this.candidateService.updateCandidate(this.form.id, candidatePayload as any).subscribe({
    next: () => {
      alert('Candidat modifié avec succès');

      // 🔄 reset
      this.form = this.getEmptyCandidate();
      this.selectedCandidat = null;
      this.selectedIndex = -1;

      this.loadCandidates();
    },
    error: (err) => {
      console.error('Erreur modification :', err);
      alert('Erreur lors de la modification');
    }
  });
}

  openDeleteModal(candidat: Candidate, index: number): void {
    this.selectedCandidat = { ...candidat };
    this.selectedIndex = index;
  }

 deleteCandidat(id: number): void {
  if (!confirm('Voulez-vous vraiment supprimer ce candidat ?')) {
    return;
  }

  this.candidateService.deleteCandidate(id).subscribe({
    next: () => {
      alert('Candidat supprimé avec succès');

      // 🔄 recharger la liste
      if (this.loadCandidates) {
        this.loadCandidates();
      }
    },
    error: (err) => {
      console.error('Erreur suppression :', err);
      alert('Erreur lors de la suppression');
    }
  });
}

  getFilteredCandidats(): Candidate[] {
    if (!this.searchTerm.trim()) {
      return this.candidats;
    }

    const searchLower = this.searchTerm.toLowerCase();

    return this.candidats.filter(
      (c) =>
        c.nom.toLowerCase().includes(searchLower) ||
        c.prenom.toLowerCase().includes(searchLower)
    );
  }

  isMinor(dateNaissance: string): boolean {
    if (!dateNaissance) return false;

    const birthDate = new Date(dateNaissance);
    const today = new Date();

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age < 18;
  }

  isUnder18(): boolean {
    return this.isMinor(this.form.dateNaissance);
  }

  candidatIsUnder18(dateNaissance: string): boolean {
    return this.isMinor(dateNaissance);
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
  }
}