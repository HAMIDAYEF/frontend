import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
@Component({
  selector: 'app-navbar',
  imports: [CommonModule, FormsModule],

  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  profile = {
    username: 'admin',
    password: '',
    email: 'admin@drivingschool.com',
    drivingSchoolName: 'My Driving School',
    phone: '+212000000000'
  };

  openProfileModal() {
    const modalElement = document.getElementById('profileModal');
    if (!modalElement) return;

    const bootstrap = (window as any).bootstrap;
    if (!bootstrap || !bootstrap.Modal) return;

    const modal = new bootstrap.Modal(modalElement);
    modal.show();
  }

  updateProfile() {
    // Logique de sauvegarde (API éventuellement)
    console.log('Profile mis à jour', this.profile);

    const modalElement = document.getElementById('profileModal');
    if (!modalElement) return;

    const bootstrap = (window as any).bootstrap;
    if (!bootstrap || !bootstrap.Modal) return;

    const modalInstance = bootstrap.Modal.getInstance(modalElement);
    if (modalInstance) {
      modalInstance.hide();
    }
  }
}
