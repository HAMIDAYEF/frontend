export interface Candidate {
  id: number;
  nom: string;
  prenom: string;
  dateNaissance: string;
  dateInscription: string;
  telParent: string;
  tel: string;
  typePermis: string;
  adresse: string;
  moniteur: string;
  prix: number;
}

export const candidats: Candidate[] = [
  {
    id: 1,
    nom: 'Yefrah',
    prenom: 'Hamida',
    dateNaissance: '2008-05-15',
    dateInscription: '2023-05-15',
    telParent: '+213 555 123 456',
    tel: '+213 700 234 567',
    typePermis: 'B',
    adresse: '123 Rue de la Paix, Alger',
    moniteur: 'Ali Hassan',
    prix: 45000
  },
  {
    id: 2,
    nom: 'Boucher',
    prenom: 'Sarah',
    dateNaissance: '2005-10-22',
    dateInscription: '2023-06-10',
    telParent: '',
    tel: '+213 700 345 678',
    typePermis: 'B',
    adresse: '456 Avenue Habib Bourguiba, Alger',
    moniteur: 'Fatima Zemmouri',
    prix: 50000
  },
  {
    id: 3,
    nom: 'Benali',
    prenom: 'Karim',
    dateNaissance: '2007-03-18',
    dateInscription: '2023-07-20',
    telParent: '+213 555 456 789',
    tel: '+213 700 456 789',
    typePermis: 'B',
    adresse: '789 Rue du Commerce, Blida',
    moniteur: 'Mohammed Driss',
    prix: 48000
  }
];

