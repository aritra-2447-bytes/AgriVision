
// Centralized Media Service for Web
// Handles permissions, stream acquisition (Camera & Mic), and error classification

export type CameraErrorType = 'PERMISSION_DENIED' | 'NO_DEVICE' | 'CAMERA_IN_USE' | 'UNKNOWN';

export const cameraService = {
  /**
   * Attempts to start the camera.
   */
  async startCamera(): Promise<MediaStream> {
    // 1. Check Permission State (Web API)
    if (navigator.permissions && navigator.permissions.query) {
      try {
        // @ts-ignore
        const result = await navigator.permissions.query({ name: 'camera' });
        if (result.state === 'denied') {
          throw new Error('PERMISSION_DENIED');
        }
      } catch (e: any) {
        if (e.message === 'PERMISSION_DENIED') throw e;
      }
    }

    // 2. Request Stream
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: 'environment',
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        }
      });
      return stream;
    } catch (error: any) {
      throw this.classifyError(error);
    }
  },

  /**
   * Attempts to start the microphone.
   */
  async startMicrophone(): Promise<MediaStream> {
    // 1. Check Permission State
    if (navigator.permissions && navigator.permissions.query) {
      try {
        // @ts-ignore
        const result = await navigator.permissions.query({ name: 'microphone' });
        if (result.state === 'denied') {
          throw new Error('PERMISSION_DENIED');
        }
      } catch (e: any) {
        if (e.message === 'PERMISSION_DENIED') throw e;
      }
    }

    // 2. Request Stream
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });
      return stream;
    } catch (error: any) {
      throw this.classifyError(error);
    }
  },

  /**
   * Helper to classify media errors
   */
  classifyError(error: any): Error {
    let errorType: CameraErrorType = 'UNKNOWN';
      
    if (error.message === 'PERMISSION_DENIED') {
      errorType = 'PERMISSION_DENIED';
    } else if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
      errorType = 'PERMISSION_DENIED';
    } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
      errorType = 'NO_DEVICE';
    } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
      errorType = 'CAMERA_IN_USE';
    }

    return new Error(errorType);
  },

  /**
   * Stops all tracks on the provided media stream.
   */
  stopCamera(stream: MediaStream | null) {
    if (stream) {
      stream.getTracks().forEach(track => {
        track.stop();
        // explicit track removal isn't strictly necessary if stopped, but good for cleanup
        try { stream.removeTrack(track); } catch(e) {}
      });
    }
  }
};
