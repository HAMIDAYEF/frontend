import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../services/admin.service';
import { AuthService } from '../../services/auth.service';
import { DrivingSchoolService } from '../../services/driving-school.service';
import { FormsModule } from '@angular/forms';

@Component({
  standalone: true,
  imports: [FormsModule],
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss']
})
export class NavbarComponent implements OnInit {
  
  // On initialise avec des objets vides pour éviter que le HTML plante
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
    address: '', // Même si c'est NULL en base, l'input sera lié à cette chaîne vide
    phone: '',
    email: '',
    logo: '',
    description: '',
    phone_number: ''
  };

  newPassword: string = '';
  confirmPassword: string = '';

  constructor(
    private authService: AuthService,
    private adminService: AdminService,
    private schoolService: DrivingSchoolService
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe((user) => {
      if (user) {
        this.admin = { ...user, id: this.getAdminId(user) };
      }
    });

    this.loadAllData();
  }

  loadAllData() {
    // Récupère l'admin connecté via le token
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        if (user) {
          this.admin = { ...user, id: this.getAdminId(user) };
        }
      },
      error: (err) => console.error('Erreur Auth:', err)
    });

    this.loadSchool();
  }

  private getAdminId(admin: any): number | null {
    return admin?.id || admin?.admin_id || admin?.user_id || admin?.candidate_id || null;
  }

  private loadSchool(): void {
    this.schoolService.getById(1).subscribe({
      next: (data) => {
        this.school = data;
      },
      error: (err) => console.error('Erreur Auto-école:', err)
    });
  }

  updateAdmin() {
    const adminId = this.getAdminId(this.admin);
    if (!adminId) {
      alert('Impossible de mettre à jour : administrateur non trouvé.');
      return;
    }

    const payload: any = {
      id: adminId,
      first_name: this.admin.first_name,
      last_name: this.admin.last_name,
      firstName: this.admin.first_name,
      lastName: this.admin.last_name,
      email: this.admin.email,
      phone: this.admin.phone,
    };

    this.adminService.update(adminId, payload).subscribe({
      next: () => {
        alert('Profil administrateur mis à jour !');
        this.authService.getCurrentUser().subscribe();
        this.loadAllData();
      },
      error: (err) => alert('Erreur lors de la mise à jour de l\'admin')
    });
  }

  updateSchool() {
    if (!this.school?.id) {
      alert('Impossible de mettre à jour : auto-école non trouvée.');
      return;
    }

    this.schoolService.update(this.school.id, this.school).subscribe({
      next: () => {
        alert('Informations de l\'auto-école enregistrées !');
        this.loadAllData();
      },
      error: (err) => alert('Erreur lors de la mise à jour de l\'école')
    });
  }

  updatePassword() {
    if (!this.newPassword || !this.confirmPassword) {
      alert('Veuillez remplir les deux champs du mot de passe.');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      alert('Les mots de passe ne correspondent pas.');
      return;
    }

    const adminId = this.getAdminId(this.admin);
    if (!adminId) {
      alert('Impossible de changer le mot de passe : administrateur non trouvé.');
      return;
    }

    const payload = {
      id: adminId,
      password: this.newPassword,
      password_confirmation: this.confirmPassword
    };

    this.adminService.update(adminId, payload).subscribe({
      next: () => {
        alert('Mot de passe modifié avec succès !');
        this.newPassword = '';
        this.confirmPassword = '';
      },
      error: (err) => alert('Erreur changement mot de passe')
    });
  }
}