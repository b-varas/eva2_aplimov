import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

@Injectable({ providedIn: 'root' })
export class PhotoService {
  async takePhoto(): Promise<string | null> {
    try {
      if (Capacitor.isNativePlatform()) {
        let perm = await Camera.checkPermissions();
        if (perm.camera !== 'granted' || perm.photos !== 'granted') {
          perm = await Camera.requestPermissions();
        }
      }

      const image = await Camera.getPhoto({
        quality: 80,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: Capacitor.isNativePlatform() ? CameraSource.Prompt : CameraSource.Photos,
      });

      return image.dataUrl ?? null;
    } catch (e) {
      console.warn('Captura de foto cancelada o no disponible', e);
      return null;
    }
  }
}
