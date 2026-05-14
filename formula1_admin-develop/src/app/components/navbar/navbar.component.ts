import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; 
import { AuthService } from '../../services/auth.service';
import { AdminService } from '../../services/admin.service';
import { DrivingSchoolService } from '../../services/driving-school.service';

declare var bootstrap: any;

@Component({
  standalone: true,
  imports: [FormsModule, CommonModule],
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit {

  // 1. Data Objects
  admin: any = {
    id: null,
    first_name: '',
    last_name: '',
    email: '',
    phone: ''
  };

  school: any = {
    id: null,
    name: '',
    address: '',
    phone: '',
    email: '',
    description: ''
  };

  // 2. Password management fields
  currentPassword = '';
  newPassword = '';
  confirmPassword = '';
  passwordError = ''; 

  constructor(
    private authService: AuthService,
    private adminService: AdminService,
    private schoolService: DrivingSchoolService
  ) {}

  ngOnInit(): void {
    this.loadCurrentAdmin();
  }

  // ====================== DATA LOADING ======================

  private loadCurrentAdmin(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        if (user) {
          // Fields mapped to match your Prisma select block
          this.admin = {
            id: user.id, 
            first_name: user.firstName || '',
            last_name: user.lastName || '',
            email: user.email || '',
            phone: user.phone || '' 
          };
        }
      },
      error: (err) => console.error('Erreur chargement profil:', err)
    });
  }

  loadSchoolInfo(): void {
    // Note: Usually, the school ID is linked to the admin. 
    // If you haven't linked it yet, we use ID 1 as a default.
    const schoolId = this.admin.drivingSchoolId || 1; 
    this.schoolService.getById(schoolId).subscribe({
      next: (data) => {
        if (data) {
          this.school = data;
        }
      },
      error: (err) => console.error('Erreur chargement école:', err)
    });
  }

  // ====================== MODAL NAVIGATION ======================
  
  /**
   * Safe modal switching to prevent the grey backdrop from getting stuck
   */
  private switchModal(targetModalId: string) {
    const openModalEl = document.querySelector('.modal.show');
    if (openModalEl) {
      const modalInstance = bootstrap.Modal.getInstance(openModalEl);
      if (modalInstance) modalInstance.hide();
    }

    setTimeout(() => {
      const targetEl = document.getElementById(targetModalId);
      if (targetEl) {
        const modal = new bootstrap.Modal(targetEl);
        modal.show();
      }
    }, 300);
  }

  openProfileModal() { this.switchModal('profileModal'); }
  openEditProfileModal() { this.switchModal('editProfileModal'); }
  
  openPasswordModal() { 
    this.passwordError = ''; // Clear error when opening
    this.switchModal('passwordModal'); 
  }

  openSchoolModal() { 
    this.loadSchoolInfo(); 
    this.switchModal('schoolModal'); 
  }

  openEditSchoolModal() { this.switchModal('editSchoolModal'); }

  // ====================== UPDATE ACTIONS ======================

  updateAdmin(): void {
    if (!this.admin.id) return;

    const payload = {
      firstName: this.admin.first_name,
      lastName: this.admin.last_name,
      email: this.admin.email,
      phone: this.admin.phone 
    };

    this.adminService.update(this.admin.id, payload).subscribe({
      next: () => {
        alert('Profil mis à jour avec succès !');
        this.loadCurrentAdmin();
        this.openProfileModal();
      },
      error: (err) => alert('Erreur lors de la mise à jour du profil')
    });
  }

  /**
   * UPDATED: Implementation of the school update
   */
  updateSchool(): void {
    if (!this.school.id) {
      alert("Impossible de mettre à jour : ID de l'auto-école manquant");
      return;
    }

    this.schoolService.update(this.school.id, this.school).subscribe({
      next: () => {
        alert('Informations de l\'auto-école mises à jour !');
        this.openSchoolModal(); // Return to viewing mode
      },
      error: (err) => {
        console.error(err);
        alert('Erreur lors de la mise à jour de l\'école');
      }
    });
  }

  updatePassword(): void {
    this.passwordError = '';

    if (this.newPassword !== this.confirmPassword) {
      this.passwordError = "Les nouveaux mots de passe ne correspondent pas.";
      return;
    }

    const payload = {
      current_password: this.currentPassword,
      password: this.newPassword,
      password_confirmation: this.confirmPassword 
    };

    this.adminService.update(this.admin.id, payload).subscribe({
      next: () => {
        alert('Mot de passe modifié avec succès !');
        this.currentPassword = this.newPassword = this.confirmPassword = '';
        this.openProfileModal();
      },
      error: (err) => {
        // Captures "L'ancien mot de passe est incorrect" from your Controller
        this.passwordError = err.error?.message || 'Erreur lors du changement';
      }
    });
  }

  logout(): void {
    if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
      this.authService.logout();
      window.location.href = '/login';
    }
  }
}