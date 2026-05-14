import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../services/admin.service';
import { AuthService } from '../../services/auth.service';
import { DrivingSchoolService } from '../../services/driving-school.service';
import { FormsModule } from '@angular/forms';
import { take } from 'rxjs';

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
  pendingSchoolLoad: boolean = false;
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
  }

  public refreshProfileData(): void {
    this.loadAdmin(true);
  }

  public loadSchoolInfo(): void {
    const currentSchoolId = this.schoolId || this.admin?.schoolId || this.getSchoolId(this.admin) || this.getSchoolIdFromObject(this.school);
    if (currentSchoolId) {
      this.schoolId = currentSchoolId;
      this.loadSchool();
      return;
    }

    this.authService.currentUser$.pipe(take(1)).subscribe((user) => {
      if (user) {
        this.admin = this.normalizeAdmin(user);
        this.loadSchool();
      } else {
        this.loadAdmin(true);
      }
    });
  }

  private loadAdmin(loadSchoolAfter: boolean = false): void {
    this.pendingSchoolLoad = loadSchoolAfter;
    this.authService.getCurrentUser().subscribe({
      next: (user) => {
        if (user) {
          this.admin = this.normalizeAdmin(user);
          if (this.pendingSchoolLoad) {
            this.pendingSchoolLoad = false;
            this.loadSchool();
          }
        }
      },
      error: (err) => console.error('Erreur Auth:', err)
    });
  }

  private normalizeAdmin(admin: any): any {
    const user = admin?.user ?? admin;
    const schoolObject = user?.driving_school || user?.drivingSchool || user?.school;
    const schoolId = this.getSchoolId(user) || this.getSchoolIdFromObject(schoolObject);

    this.schoolId = schoolId;
    if (schoolObject && typeof schoolObject === 'object') {
      this.school = {
        ...this.school,
        ...schoolObject,
      };
    }

    return {
      id: this.getAdminId(user),
      first_name: user?.first_name || user?.firstName || '',
      last_name: user?.last_name || user?.lastName || '',
      email: user?.email || user?.email_address || '',
      phone: user?.phone || user?.phone_number || '',
      schoolId,
    };
  }

  private getAdminId(admin: any): number | null {
    if (!admin) {
      return null;
    }
    return admin?.id || admin?.admin_id || admin?.user_id || admin?.candidate_id || null;
  }

  private getSchoolId(admin: any): number | null {
    if (!admin) {
      return null;
    }
    return admin?.driving_school_id || admin?.drivingSchoolId || admin?.school_id || admin?.schoolId || null;
  }

  private getSchoolIdFromObject(school: any): number | null {
    if (!school || typeof school !== 'object') {
      return null;
    }
    return school?.id || school?.school_id || school?.drivingSchoolId || school?.driving_school_id || null;
  }

  private loadSchool(): void {
    const schoolId = this.schoolId || this.getSchoolIdFromObject(this.school);
    if (!schoolId) {
      console.warn('Aucun identifiant d’auto-école disponible pour le chargement.');
      return;
    }

    this.schoolService.getById(schoolId).subscribe({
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

  private loadAllData(): void {
    this.loadAdmin(true);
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
      current_password: this.currentPassword,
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