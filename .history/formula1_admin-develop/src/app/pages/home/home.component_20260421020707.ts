import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {

  // Données pour le formulaire Nouveau Candidat
  form: any = {
    firstName: '',
    lastName: '',
    birthDate: '',
    registrationDate: new Date().toISOString().split('T')[0],
    phone: '',
    email: '',
    licenseType: 'B',
    bloodType: 'A+',
    address: '',
    totalPrice: 0
  };

  // Données pour le formulaire Nouvelle Séance (Planning)
  selectedSession: any = {
    candidate_name: '',
    instructor_name: '',
    date: '',
    start_time: '',
    end_time: '',
    lesson_type: 'Conduite'
  };

  // Listes pour les suggestions (Datalists)
  instructors: any[] = [
    { firstName: 'Ahmed', lastName: 'BENALI' },
    { firstName: 'Said', lastName: 'AMRANI' }
  ];

  allCandidates: any[] = [
    { firstName: 'Sarah', lastName: 'L.' },
    { firstName: 'Amine', lastName: 'K.' }
  ];

  // État du modal planning
  isEditMode: boolean = false;
  instructorName: string = '';

  // Liste des examens (statique pour le design, à lier à ton API plus tard)
  exams: any[] = [
    { date: '22 Avril 2026', time: '09:30', candidate: 'Sarah L.', type: 'Code' },
    { date: '24 Avril 2026', time: '14:00', candidate: 'Sarah L.', type: 'Conduite' }
  ];

  constructor() {}

  ngOnInit(): void {
    // Ici, tu pourras appeler tes services pour charger les vrais moniteurs et candidats
  }

  // Méthode pour ajouter un candidat
  addCandidat(): void {
    console.log('Données du candidat à envoyer à l\'API:', this.form);
    // Logique d'appel vers ton CandidatService ici
    alert('Candidat ajouté avec succès (Simulation)');
    this.resetForm();
  }

  // Helper pour afficher le nom complet dans les listes
  getDisplayName(person: any): string {
    return person ? `${person.firstName} ${person.lastName}` : '';
  }

  // Fonctions de recherche (utilisées par (change) dans ton HTML)
  onCandidateSearchChange(): void {
    console.log('Recherche candidat:', this.selectedSession.candidate_name);
  }

  onInstructorSearchChange(): void {
    console.log('Recherche moniteur:', this.selectedSession.instructor_name);
  }

  private resetForm(): void {
    this.form = {
      firstName: '',
      lastName: '',
      birthDate: '',
      registrationDate: new Date().toISOString().split('T')[0],
      phone: '',
      email: '',
      licenseType: 'B',
      bloodType: 'A+',
      address: '',
      totalPrice: 0
    };
    this.instructorName = '';
  }
}