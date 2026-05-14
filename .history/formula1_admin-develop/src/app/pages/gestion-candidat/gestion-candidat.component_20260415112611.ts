// FILE: gestion-candidat.component.ts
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

  // Form model (matches backend fields as much as possible)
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
        this.candidats = Array.isArray(data) ? data : data.data || data.records || [];
        console.log('Candidats chargés:', this.candidats);
      },
      error: (err) => {
        console.error('Erreur lors du chargement des candidats:', err);
        this.candidats = [];
      }
    });
  }

  // ====================== CREATE ======================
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
        this.form = this.getEmptyForm(); // reset form
        // Close modal (Bootstrap)
        const modal = document.getElementById('addEmployeModal');
        if (modal) (window as any).bootstrap.Modal.getInstance(modal)?.hide();
      },
      error: (err) => {
        console.error('Erreur création:', err);
        alert('Erreur lors de l\'ajout du candidat');
      }
    });
  }

  // ====================== UPDATE ======================
  updateCandidat(): void {
    if (!this.form.id) {
      alert('ID du candidat manquant');
      return;
    }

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
        const modal = document.getElementById('modifyCandidatModal');
        if (modal) (window as any).bootstrap.Modal.getInstance(modal)?.hide();
      },
      error: (err) => {
        console.error('Erreur mise à jour:', err);
        alert('Erreur lors de la modification');
      }
    });
  }

  // ====================== DELETE ======================
  deleteCandidat(id: number): void {
    if (!confirm('Voulez-vous vraiment supprimer ce candidat ?')) return;

    this.candidateService.deleteCandidate(id).subscribe({
      next: () => {
        alert('Candidat supprimé avec succès');
        this.loadCandidates();
      },
      error: (err) => {
        console.error('Erreur suppression:', err);
        alert('Erreur lors de la suppression');
      }
    });
  }

  // ====================== UI HELPERS ======================
  viewCandidat(c: any): void {
    this.selectedCandidat = { ...c };
  }

  openEditModal(candidat: any): void {
    this.form = { ...candidat };
  }

  getFilteredCandidats(): any[] {
    if (!this.searchTerm.trim()) return this.candidats;

    const term = this.searchTerm.toLowerCase();
    return this.candidats.filter(c =>
      c.firstName?.toLowerCase().includes(term) ||
      c.lastName?.toLowerCase().includes(term)
    );
  }
}