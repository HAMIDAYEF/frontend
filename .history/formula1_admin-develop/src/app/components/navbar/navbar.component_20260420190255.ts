import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { AdminService } from '../../services/admin.service';
import { DrivingSchoolService } from '../../services/driving-school.service';

declare var bootstrap: any;   // ← Important pour Bootstrap

@Component({
  standalone: true,
  imports: [FormsModule],
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit {

  admin: any = {
    first_name: '',
    last_name: '',
    email: '',
    phone: ''
  };

  school: any = {
    name: '',
    address: '',
    phone: '',
    email: '',
    description: ''
  };

  currentPassword: string = '';
  newPassword: string = '';
  confirmPassword: string = '';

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
            first_name: user.first_name || user.firstName || '',
            last_name: user.last_name || user.lastName || '',
            email: user.email || '',
            phone: user.phone || user.phone_number || ''
          };
        }
      },
      error: (err) => console.error('Erreur chargement admin:', err)
    });
  }

  // ====================== OUVERTURE MODALS ======================
  openProfileModal() {
    this.hideAllModals();
    setTimeout(() => {
      const modal = new bootstrap.Modal(document.getElementById('profileModal')!);
      modal.show();
    }, 150);
  }

  openSchoolModal() {
    this.loadSchoolInfo();
    this.hideAllModals();
    setTimeout(() => {
      const modal = new bootstrap.Modal(document.getElementById('schoolModal')!);
      modal.show();
    }, 150);
  }

  openEditProfileModal() {
    this.hideAllModals();
    setTimeout(() => {
      const modal = new bootstrap.Modal(document.getElementById('editProfileModal')!);
      modal.show();
    }, 150);
  }

  openEditSchoolModal() {
    this.hideAllModals();
    setTimeout(() => {
      const modal = new bootstrap.Modal(document.getElementById('editSchoolModal')!);
      modal.show();
    }, 150);
  }

  openPasswordModal() {
    this.hideAllModals();
    setTimeout(() => {
      const modal = new bootstrap.Modal(document.getElementById('passwordModal')!);
      modal.show();
    }, 150);
  }

  private hideAllModals() {
    const modals = document.querySelectorAll('.modal.show');
    modals.forEach(modalEl => {
      const modalInstance = bootstrap.Modal.getInstance(modalEl);
      if (modalInstance) modalInstance.hide();
    });
  }

  // ====================== CHARGEMENT & MISE À JOUR ======================
  loadSchoolInfo(): void {
    const schoolId = 1; // Change si tu as le vrai schoolId
    this.schoolService.getById(schoolId).subscribe({
      next: (data) => this.school = data || {},
      error: (err) => console.error('Erreur école:', err)
    });
  }

  updateAdmin(): void {
    const adminId = this.admin.id || 1;

    const payload = {
      firstName: this.admin.first_name,
      lastName: this.admin.last_name,
      email: this.admin.email,
      phone: this.admin.phone
    };

    this.adminService.update(adminId, payload).subscribe({
      next: () => {
        alert('Profil mis à jour !');
        this.loadCurrentAdmin();
      },
      error: (err) => alert('Erreur mise à jour profil')
    });
  }

  updateSchool(): void {
    if (!this.school.id) return alert("École non trouvée");

    this.schoolService.update(this.school.id, this.school).subscribe({
      next: () => alert('Auto-école mise à jour !'),
      error: (err) => alert('Erreur mise à jour école')
    });
  }

  updatePassword(): void {
    if (this.newPassword !== this.confirmPassword) {
      return alert("Les mots de passe ne correspondent pas");
    }

    const adminId = this.admin.id || 1;

    const payload = {
      current_password: this.currentPassword,
      password: this.newPassword
    };

    this.adminService.update(adminId, payload).subscribe({
      next: () => {
        alert('Mot de passe modifié avec succès !');
        this.currentPassword = this.newPassword = this.confirmPassword = '';
      },
      error: (err) => alert('Erreur lors du changement de mot de passe')
    });
  }  
  logout(): void {
    if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
      this.authService.logout();
      // Redirection vers la page de login
      window.location.href = '/login';
    }
  }
}