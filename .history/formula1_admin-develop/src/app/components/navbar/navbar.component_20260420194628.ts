import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common'; // Added for pipe/conditional support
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
          // Mapping fields to match your PostgreSQL backend structure
          this.admin = {
            id: user.id || user._id, 
            first_name: user.first_name || user.firstName || '',
            last_name: user.last_name || user.lastName || '',
            email: user.email || '',
            // Check all common naming variations for the phone number
            phone: user.phone || user.phone_number || user.phoneNumber || ''
          };
        }
      },
      error: (err) => console.error('Erreur chargement admin:', err)
    });
  }

  loadSchoolInfo(): void {
    // Assuming schoolId 1 for now; adjust if your backend provides a specific ID
    const schoolId = 1; 
    this.schoolService.getById(schoolId).subscribe({
      next: (data) => {
        if (data) {
          this.school = data;
        }
      },
      error: (err) => console.error('Erreur chargement école:', err)
    });
  }

  // ====================== IMPROVED MODAL HANDLING ======================
  
  /**
   * Closes any open modal and opens the target modal safely.
   * This prevents the backdrop from getting stuck.
   */
  private switchModal(targetModalId: string) {
    const openModalEl = document.querySelector('.modal.show');
    if (openModalEl) {
      const modalInstance = bootstrap.Modal.getInstance(openModalEl);
      if (modalInstance) {
        modalInstance.hide();
      }
    }

    // Delay ensures the fade-out animation completes before opening the next
    setTimeout(() => {
      const targetEl = document.getElementById(targetModalId);
      if (targetEl) {
        const modal = new bootstrap.Modal(targetEl);
        modal.show();
      }
    }, 300);
  }

  openProfileModal() {
    this.switchModal('profileModal');
  }

  openSchoolModal() {
    this.loadSchoolInfo();
    this.switchModal('schoolModal');
  }

  openEditProfileModal() {
    this.switchModal('editProfileModal');
  }

  openEditSchoolModal() {
    this.switchModal('editSchoolModal');
  }

  openPasswordModal() {
    this.switchModal('passwordModal');
  }

  // ====================== ACTIONS ======================

  updateAdmin(): void {
    if (!this.admin.id) {
      alert("ID Admin introuvable.");
      return;
    }

    const payload = {
      firstName: this.admin.first_name,
      lastName: this.admin.last_name,
      email: this.admin.email,
      phone_number: this.admin.phone // Ensure this matches your Node.js/PostgreSQL field
    };

    this.adminService.update(this.admin.id, payload).subscribe({
      next: () => {
        alert('Profil mis à jour avec succès !');
        this.loadCurrentAdmin();
        this.openProfileModal(); // Return to view mode
      },
      error: (err) => alert('Erreur lors de la mise à jour')
    });
  }

  updateSchool(): void {
    if (!this.school.id) {
      alert("Impossible de mettre à jour l'école : ID manquant");
      return;
    }

    this.schoolService.update(this.school.id, this.school).subscribe({
      next: () => {
        alert('Informations de l\'auto-école mises à jour !');
        this.openSchoolModal(); // Return to view mode
      },
      error: (err) => alert('Erreur lors de la mise à jour de l\'école')
    });
  }

  updatePassword(): void {
    if (this.newPassword !== this.confirmPassword) {
      alert("Les mots de passe ne correspondent pas");
      return;
    }

    const payload = {
      current_password: this.currentPassword,
      password: this.newPassword
    };

    this.adminService.update(this.admin.id, payload).subscribe({
      next: () => {
        alert('Mot de passe modifié avec succès !');
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.openProfileModal();
      },
      error: (err) => alert('Erreur lors du changement de mot de passe')
    });
  }

  logout(): void {
    if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
      this.authService.logout();
      window.location.href = '/login';
    }
  }
}