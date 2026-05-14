import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CandidateService } from '../../services/candidate.service';
import { InstructorService } from '../../services/instructor.service';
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
  instructors: any[] = []; 
instructorName: string = '';

  form: any = this.getEmptyForm();
  selectedCandidat: any = null;

  constructor(private candidateService: CandidateService, private instructorService: InstructorService) {}

  ngOnInit(): void {
    this.loadCandidates();
    this.loadInstructors();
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
      next: (data: any) => {
        // Handle different possible response formats
        const rawData = Array.isArray(data) ? data : (data.data || data.records || data || []);
        
        this.candidats = rawData.map((item: any) => ({
          id: item.id,
          firstName: item.firstName || item.first_name || '',
          lastName: item.lastName || item.last_name || '',
          email: item.email,
          birthDate: item.birthDate || item.birth_date,
          registrationDate: item.registrationDate || item.registration_date,
          phone: item.phone,
          licenseType: item.licenseType || item.license_type,
          bloodType: item.bloodType || item.blood_type,
          address: item.address,
          instructorId: item.instructorId || item.instructor_id,
          drivingSchoolId: item.drivingSchoolId || item.driving_school_id,
          totalPrice: item.totalPrice || item.total_price
        }));

        console.log('✅ Loaded candidates:', this.candidats);
      },
      error: (err) => {
        console.error('❌ Error loading candidates:', err);
        this.candidats = [];
      }
    });
  }
findInstructorId(): void {
  const selected = this.instructors.find(ins => 
    `${ins.firstName} ${ins.lastName}` === this.instructorName
  );
  if (selected) {
    this.form.instructorId = selected.id;
  }
}
  // ==================== ADD CANDIDAT ====================
addCandidat(): void {
  // 1. On cherche l'ID correspondant au nom choisi dans la datalist
  this.findInstructorId(); 

  const payload = {
    firstName: this.form.firstName,
    lastName: this.form.lastName,
    birthDate: this.form.birthDate,
    email: this.form.email || null,
    phone: this.form.phone || null,
    licenseType: this.form.licenseType,
    bloodType: this.form.bloodType,
    address: this.form.address || null,
    // 2. Maintenant this.form.instructorId contient le bon ID (ex: 17)
    instructorId: Number(this.form.instructorId), 
    drivingSchoolId: Number(this.form.drivingSchoolId),
    totalPrice: Number(this.form.totalPrice) || 0,
    registrationDate: this.form.registrationDate
  };

  this.candidateService.createCandidate(payload).subscribe({
    next: (res) => {
      alert('Candidat ajouté avec succès !');
      this.loadCandidates();
      this.instructorName = ''; // Vider le nom après succès
      this.form = this.getEmptyForm();
      this.closeModal('addEmployeModal');
    },
    error: (err) => {
      console.error('Create error:', err);
      alert('Erreur lors de l\'ajout du candidat.');
    }
  });
}

  // ==================== UPDATE ====================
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
        this.closeModal('modifyCandidatModal');
      },
      error: (err) => {
        console.error('Update error:', err);
        alert('Erreur lors de la modification');
      }
    });
  }

  // ==================== DELETE ====================
  deleteCandidat(id: number): void {
    if (!confirm('Voulez-vous vraiment supprimer ce candidat ?')) return;

    this.candidateService.deleteCandidate(id).subscribe({
      next: () => {
        alert('Candidat supprimé avec succès');
        this.loadCandidates();
        this.closeModal('deleteCandidatModal');
      },
      error: (err) => {
        console.error('Delete error:', err);
        alert('Erreur lors de la suppression');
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
    if (!this.searchTerm.trim()) return this.candidats;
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
  loadInstructors(): void {
  this.instructorService.getAll().subscribe({
    next: (data: any) => {
      this.instructors = Array.isArray(data) ? data : (data.records || data.data || []);
    }
  });
}

// Fonction 2 : À insérer au début de votre fonction addCandidat()
// Cette logique transforme le nom en ID avant l'envoi

}