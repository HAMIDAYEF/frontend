import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { AdminService } from '../../services/admin.service';
import { DrivingSchoolService } from '../../services/driving-school.service';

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

  loadSchoolInfo(): void {
    // On suppose que l'admin a un drivingSchoolId ou on prend l'id 1 par défaut
    const schoolId = 1; // À adapter si tu as le schoolId dans l'admin

    this.schoolService.getById(schoolId).subscribe({
      next: (data) => {
        this.school = data || {};
      },
      error: (err) => console.error('Erreur chargement école:', err)
    });
  }

  updateAdmin(): void {
    const adminId = this.admin.id || 1; // À adapter selon ton auth

    const payload = {
      firstName: this.admin.first_name,
      lastName: this.admin.last_name,
      email: this.admin.email,
      phone: this.admin.phone
    };

    this.adminService.update(adminId, payload).subscribe({
      next: () => {
        alert('Profil mis à jour avec succès !');
        this.loadCurrentAdmin(); // Recharger les données
      },
      error: (err) => alert('Erreur lors de la mise à jour')
    });
  }

  updateSchool(): void {
    if (!this.school.id) {
      alert("Impossible de mettre à jour l'école");
      return;
    }

    this.schoolService.update(this.school.id, this.school).subscribe({
      next: () => {
        alert('Informations de l\'auto-école mises à jour !');
      },
      error: (err) => alert('Erreur lors de la mise à jour de l\'école')
    });
  }

  updatePassword(): void {
    if (this.newPassword !== this.confirmPassword) {
      alert("Les mots de passe ne correspondent pas");
      return;
    }

    const adminId = this.admin.id || 1;

    const payload = {
      current_password: this.currentPassword,
      password: this.newPassword
    };

    this.adminService.update(adminId, payload).subscribe({
      next: () => {
        alert('Mot de passe modifié avec succès !');
        this.currentPassword = '';
        this.newPassword = '';
        this.confirmPassword = '';
      },
      error: (err) => alert('Erreur changement mot de passe')
    });
  }

  // Fonctions pour gérer les modals proprement
  switchModal(fromId: string, toId: string): void {
    const fromModal = document.getElementById(fromId);
    const toModal = document.getElementById(toId);

    if (fromModal) {
      const bootstrapModal = (window as any).bootstrap.Modal.getInstance(fromModal) || 
                            new (window as any).bootstrap.Modal(fromModal);
      bootstrapModal.hide();
    }

    setTimeout(() => {
      if (toModal) {
        const bootstrapModal = new (window as any).bootstrap.Modal(toModal);
        bootstrapModal.show();
      }
    }, 300);
  }
}