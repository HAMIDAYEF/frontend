import { Component, OnInit } from '@angular/core';
import { AdminService } from '../../services/admin.service'; 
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
  
  // CRITIQUE : On initialise avec des objets vides pour éviter que le HTML 
  // ne plante avant que les données n'arrivent de la base de données.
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

  constructor(
    private adminService: AdminService,
    private schoolService: DrivingSchoolService
  ) {}

  ngOnInit(): void {
    this.loadAllData();
  }

  loadAllData() {
    // On récupère l'admin (ID 1)
    this.adminService.getById(1).subscribe({
      next: (data) => {
        this.admin = data;
      },
      error: (err) => console.error('Erreur Admin:', err)
    });

    // On récupère l'auto-école (ID 1)
    this.schoolService.getById(1).subscribe({
      next: (data) => {
        // Si data contient des valeurs NULL, elles seront assignées ici
        this.school = data;
      },
      error: (err) => console.error('Erreur Auto-école:', err)
    });
  }

  updateAdmin() {
    if (this.admin.id) {
      this.adminService.update(this.admin.id, this.admin).subscribe({
        next: () => {
          alert('Profil administrateur mis à jour !');
          this.loadAllData();
        },
        error: (err) => alert('Erreur lors de la mise à jour de l\'admin')
      });
    } else {
      this.adminService.create(this.admin).subscribe({
        next: (data) => {
          this.admin = data;
          alert('Profil administrateur créé !');
          this.loadAllData();
        },
        error: (err) => alert('Erreur lors de la création de l\'admin')
      });
    }
  }

  updateSchool() {
    // Cette fonction enverra les nouvelles valeurs (ex: l'adresse remplie) au serveur
    this.schoolService.update(this.school.id, this.school).subscribe({
      next: () => {
        alert('Informations de l\'auto-école enregistrées !');
        this.loadAllData();
      },
      error: (err) => alert('Erreur lors de la mise à jour de l\'école')
    });
  }

  updatePassword(newPass: string) {
    if (!newPass) return;
    
    // Attention : Généralement le changement de mot de passe a sa propre méthode 
    // ou un format spécial (ex: { password: newPass })
    this.adminService.update(this.admin.id, { password: newPass }).subscribe({
      next: () => alert('Mot de passe modifié avec succès !'),
      error: (err) => alert('Erreur changement mot de passe')
    });
  }
}