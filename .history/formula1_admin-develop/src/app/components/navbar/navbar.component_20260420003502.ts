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

  schoolId: number | null = null;

  currentPassword: string = '';
  newPassword: string = '';
  confirmPassword: string = '';

  constructor(
    private authService: AuthService,
    private adminService: AdminService,
    private schoolService: DrivingSchoolService
  ) {}

  ngOnInit(): void {
    this.loadAdmin();

    this.authService.currentUser$.subscribe((user) => {
      if (user) {
        this.admin = this.normalizeAdmin(user);
      }
    });
  }

  private loadAdmin(): void {
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        if (user) {
          this.admin = this.normalizeAdmin(user);
        }
      },
      error: (err) => console.error('Erreur Auth:', err)
    });
  }

  private normalizeAdmin(admin: any): any {
    const id = this.getAdminId(admin);
    const schoolId = this.getSchoolId(admin) ?? 1;
    this.schoolId = schoolId;
    return {
      id,
      first_name: admin.first_name || admin.firstName || '',
      last_name: admin.last_name || admin.lastName || '',
      email: admin.email || admin.email_address || '',
      phone: admin.phone || admin.phone_number || '',
      schoolId,
    };
  }

  private getAdminId(admin: any): number | null {
    return admin?.id || admin?.admin_id || admin?.user_id || admin?.candidate_id || null;
  }

  private getSchoolId(admin: any): number | null {
    return admin?.driving_school_id || admin?.drivingSchoolId || admin?.school_id || admin?.schoolId || null;
  }

  private loadSchool(): void {
    const schoolId = this.schoolId ?? 1;
    this.schoolService.getById(schoolId).subscribe({
      next: (data) => {
        this.school = data;
      },
      error: (err) => console.error('Erreur Auto-école:', err)
    });
  }

  public loadSchoolInfo(): void {
    this.loadSchool();
  }

  updateAdmin() {
    const adminId = this.getAdminId(this.admin);
    if (!adminId) {
      alert('Impossible de mettre à jour : administrateur non trouvé.');
      return;
    }

    const payload: any = {
      id: adminId,
   
      firstName: this.admin.first_name,
      lastName: this.admin.last_name,
      email: this.admin.email,
      phone: this.admin.phone,
    };

    this.adminService.update(adminId, payload).subscribe({
      next: () => {
        alert('Profil administrateur mis à jour !');
        this.authService.getCurrentUser().subscribe();
        this.loadAdmin();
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
        this.loadSchool();
      },
      error: (err) => alert('Erreur lors de la mise à jour de l\'école')
    });
  }

  updatePassword() {
    if (!this.currentPassword || !this.newPassword || !this.confirmPassword) {
      alert('Veuillez remplir tous les champs du mot de passe.');
      return;
    }

    if (this.newPassword !== this.confirmPassword) {
      alert('Le nouveau mot de passe et la confirmation ne correspondent pas.');
      return;
    }

    const adminId = this.getAdminId(this.admin);
    if (!adminId) {
      alert('Impossible de changer le mot de passe : administrateur non trouvé.');
      return;
    }

    const payload = {
      id: adminId,
      current_password: this.currentPassword,
      password: this.newPassword,
      password_confirmation: this.confirmPassword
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

  private getBootstrap(): any {
    return (window as any).bootstrap;
  }

  private getModalInstance(modalId: string): any {
    const element = document.getElementById(modalId);
    const bootstrap = this.getBootstrap();
    if (!element || !bootstrap) {
      return null;
    }

    let instance = bootstrap.Modal.getInstance(element);
    if (!instance) {
      instance = new bootstrap.Modal(element);
    }
    return instance;
  }

  private hideModal(modalId: string): void {
    const modal = this.getModalInstance(modalId);
    modal?.hide();
  }

  private showModal(modalId: string): void {
    const modal = this.getModalInstance(modalId);
    modal?.show();
  }

  public switchModal(fromModalId: string, toModalId: string): void {
    this.hideModal(fromModalId);
    setTimeout(() => this.showModal(toModalId), 250);
  }
}