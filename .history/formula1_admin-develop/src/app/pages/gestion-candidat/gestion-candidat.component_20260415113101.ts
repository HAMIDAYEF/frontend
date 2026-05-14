import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CandidateService } from '../../services/candidate.service';

@Component({
  selector: 'app-gestion-candidat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './gestion-candidat.component.html',
  styleUrls: ['./gestion-candidat.component.scss']
})
export class GestionCandidatComponent implements OnInit {

  candidats: any[] = [];
  searchTerm: string = '';

  form: any = this.getEmptyForm();
  selectedCandidat: any = null;

  constructor(private candidateService: CandidateService) {}

  ngOnInit(): void {
    this.loadCandidates();
  }

  private getEmptyForm() {
    return {
      firstName: '',
      lastName: '',
      birthDate: '',
      email: '',
      phone: '',
      licenseType: 'B',
      bloodType: 'O+',
      address: '',
      instructorId: 1,
      drivingSchoolId: 1,
      totalPrice: 0,
      registrationDate: new Date().toISOString().split('T')[0]
    };
  }

  loadCandidates(): void {
    this.candidateService.getAllCandidates().subscribe({
      next: (data) => {
        this.candidats = Array.isArray(data) ? data : [];
      },
      error: (err) => {
        console.error('Erreur chargement candidats:', err);
        this.candidats = [];
      }
    });
  }

  // ADD
  addCandidat(): void {
    const payload = {
      firstName: this.form.firstName,
      lastName: this.form.lastName,
      birthDate: this.form.birthDate,
      email: this.form.email || null,
      phone: this.form.phone || null,
      licenseType: this.form.licenseType,
      bloodType: this.form.bloodType,
      address: this.form.address || null,
      instructorId: Number(this.form.instructorId),
      drivingSchoolId: Number(this.form.drivingSchoolId),
      totalPrice: Number(this.form.totalPrice) || 0,
      registrationDate: this.form.registrationDate
    };

    this.candidateService.createCandidate(payload).subscribe({
      next: () => {
        alert('Candidat ajouté avec succès !');
        this.loadCandidates();
        this.form = this.getEmptyForm();
        this.closeModal('addEmployeModal');
      },
      error: (err) => {
        console.error(err);
        alert('Erreur lors de l\'ajout');
      }
    });
  }

  // UPDATE
  updateCandidat(): void {
    if (!this.form.id) return alert('ID manquant');

    const payload = {
      firstName: this.form.firstName,
      lastName: this.form.lastName,
      birthDate: this.form.birthDate,
      email: this.form.email || null,
      phone: this.form.phone || null,
      licenseType: this.form.licenseType,
      bloodType: this.form.bloodType,
      address: this.form.address || null,
      instructorId: Number(this.form.instructorId),
      drivingSchoolId: Number(this.form.drivingSchoolId),
      totalPrice: Number(this.form.totalPrice) || 0
    };

    this.candidateService.updateCandidate(this.form.id, payload).subscribe({
      next: () => {
        alert('Candidat modifié avec succès');
        this.loadCandidates();
        this.form = this.getEmptyForm();
        this.closeModal('modifyCandidatModal');
      },
      error: (err) => {
        console.error(err);
        alert('Erreur lors de la modification');
      }
    });
  }

  // DELETE
  deleteCandidat(id: number): void {
    this.candidateService.deleteCandidate(id).subscribe({
      next: () => {
        alert('Candidat supprimé');
        this.loadCandidates();
        this.closeModal('deleteCandidatModal');
      },
      error: (err) => {
        console.error(err);
        alert('Erreur suppression');
      }
    });
  }

  viewCandidat(c: any): void {
    this.selectedCandidat = { ...c };
  }

  openEditModal(c: any): void {
    this.form = { ...c };
  }

  openDeleteModal(c: any): void {
    this.selectedCandidat = { ...c };
  }

  getFilteredCandidats(): any[] {
    if (!this.searchTerm) return this.candidats;
    const term = this.searchTerm.toLowerCase();
    return this.candidats.filter(c => 
      (c.firstName || '').toLowerCase().includes(term) || 
      (c.lastName || '').toLowerCase().includes(term)
    );
  }

  private closeModal(modalId: string): void {
    const modalEl = document.getElementById(modalId);
    if (modalEl) {
      const modal = (window as any).bootstrap?.Modal.getInstance(modalEl);
      modal?.hide();
    }
  }
}