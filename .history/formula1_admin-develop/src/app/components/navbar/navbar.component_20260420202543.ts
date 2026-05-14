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

  // Password Fields
  currentPassword: string = '';
  newPassword: string = '';
  confirmPassword: string = '';
  
  // NEW: Property to hold error messages for the UI
  passwordError: string = '';

  constructor(
    private authService: AuthService,
    private adminService: AdminService,
    private schoolService: DrivingSchoolService
  ) {}

  ngOnInit(): void {
    this.loadCurrentAdmin();
  }

  private loadCurrentAdmin(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        if (user) {
          this.admin = {
            id: user.id || user._id, 
            first_name: user.firstName || user.first_name || '',
            last_name: user.lastName || user.last_name || '',
            email: user.email || '',
            // Now correctly receives 'phone' from your auth.service.js fix
            phone: user.phone || '' 
          };
        }
      },
      error: (err) => console.error('Erreur chargement admin:', err)
    });
  }

  loadSchoolInfo(): void {
    const schoolId = 1; 
    this.schoolService.getById(schoolId).subscribe({
      next: (data) => {
        if (data) this.school = data;
      },
      error: (err) => console.error('Erreur chargement école:', err)
    });
  }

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
  openSchoolModal() { this.loadSchoolInfo(); this.switchModal('schoolModal'); }
  openEditProfileModal() { this.switchModal('editProfileModal'); }
  openEditSchoolModal() { this.switchModal('editSchoolModal'); }
  openPasswordModal() { 
    this.passwordError = ''; // Clear errors when opening
    this.switchModal('passwordModal'); 
  }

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
        alert('Profil mis à jour !');
        this.loadCurrentAdmin();
        this.openProfileModal();
      },
      error: (err) => alert('Erreur lors de la mise à jour')
    });
  }

  // ====================== UPDATED PASSWORD FUNCTION ======================

  updatePassword(): void {
    this.passwordError = '';

    // 1. Frontend validation
    if (this.newPassword !== this.confirmPassword) {
      this.passwordError = "Les nouveaux mots de passe ne correspondent pas.";
      return;
    }

    if (!this.currentPassword || !this.newPassword) {
      this.passwordError = "Veuillez remplir tous les champs.";
      return;
    }

    // 2. Prepare payload matching your new Backend Service logic
    const payload = {
      current_password: this.currentPassword,
      password: this.newPassword,
      password_confirmation: this.confirmPassword // Critical for your backend check
    };

    this.adminService.update(this.admin.id, payload).subscribe({
      next: () => {
        alert('Mot de passe modifié avec succès !');
        this.resetPasswordFields();
        this.openProfileModal();
      },
      error: (err) => {
        // 3. Capture the specific error from AdminController (e.g., 401 Unauthorized)
        this.passwordError = err.error?.message || 'Erreur lors du changement de mot de passe';
      }
    });
  }

  private resetPasswordFields() {
    this.currentPassword = '';
    this.newPassword = '';
    this.confirmPassword = '';
    this.passwordError = '';
  }

  logout(): void {
    if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
      this.authService.logout();
      window.location.href = '/login';
    }
  }
}