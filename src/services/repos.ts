import type { Assignment, FixedService, Member, ServiceException, Song, SoundTeam, SpecialEvent, Unavailability } from '../types';
import { table } from './db';

// Una "tabla" por entidad (futuras tablas de Supabase).
export const membersRepo = table<Member>('members');
export const fixedRepo = table<FixedService>('fixed_services');
export const exceptionsRepo = table<ServiceException>('service_exceptions');
export const eventsRepo = table<SpecialEvent>('special_events');
export const assignmentsRepo = table<Assignment>('assignments');
export const unavailRepo = table<Unavailability>('unavailabilities');
export const soundTeamsRepo = table<SoundTeam>('sound_teams');
export const songsRepo = table<Song>('songs');
