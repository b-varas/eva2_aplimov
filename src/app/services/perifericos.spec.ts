import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { LocationService } from './location.service';
import { PhotoService } from './photo.service';

vi.mock('@capacitor/camera', () => ({
  CameraResultType: { DataUrl: 'dataUrl', Uri: 'uri', Base64: 'base64' },
  CameraSource: { Camera: 'CAMERA', Photos: 'PHOTOS', Prompt: 'PROMPT' },
  Camera: {
    requestPermissions: vi.fn().mockResolvedValue({ camera: 'granted', photos: 'granted' }),
    getPhoto: vi.fn().mockResolvedValue({
      dataUrl: 'data:image/jpeg;base64,fotoDePrueba',
      webPath: 'data:image/jpeg;base64,fotoDePrueba',
      format: 'jpeg',
      saved: false,
    }),
  },
}));

vi.mock('@capacitor/geolocation', () => ({
  Geolocation: {
    requestPermissions: vi.fn().mockResolvedValue({ location: 'granted', coarseLocation: 'granted' }),
    getCurrentPosition: vi.fn().mockResolvedValue({
      coords: {
        latitude: -33.4489,
        longitude: -70.6693,
        accuracy: 10,
      },
      timestamp: Date.now(),
    }),
  },
}));

describe('Pruebas Automatizadas de Periféricos', () => {
  let photoService: PhotoService;
  let locationService: LocationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    photoService = TestBed.inject(PhotoService);
    locationService = TestBed.inject(LocationService);
  });

  it('debe capturar una foto usando PhotoService', async () => {
    const foto = await photoService.takePhoto();
    expect(foto).toBeTruthy();
  });

  it('debe obtener coordenadas GPS usando LocationService', async () => {
    const coords = await locationService.getCurrentLocation();
    expect(coords?.lat).toBe(-33.4489);
    expect(coords?.lng).toBe(-70.6693);
  });
});
