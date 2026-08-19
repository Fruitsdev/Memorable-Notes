import { Note } from './note';

export interface SharedNote extends Note {
  ownerName: string;
  ownerEmail: string;
  permission: 'viewer' | 'editor';
}