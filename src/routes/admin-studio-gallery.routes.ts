import { Router } from 'express';
import {
  addAdminStudioGalleryEdit, addAdminStudioGalleryPhotos, createAdminStudioGallery,
  deleteAdminStudioGalleryEdit, deleteAdminStudioGalleryPhoto, getAdminStudioGallery,
  listAdminStudioGalleries, updateAdminStudioGallery, updateAdminStudioGalleryEdit,
} from '../controllers/studio-gallery.controller.js';
const router = Router();
router.get('/galleries', listAdminStudioGalleries);
router.post('/galleries', createAdminStudioGallery);
router.get('/galleries/:id', getAdminStudioGallery);
router.patch('/galleries/:id', updateAdminStudioGallery);
router.post('/galleries/:id/photos', addAdminStudioGalleryPhotos);
router.delete('/galleries/:id/photos/:photoId', deleteAdminStudioGalleryPhoto);
router.post('/galleries/:id/edits', addAdminStudioGalleryEdit);
router.patch('/galleries/:id/edits/:editId', updateAdminStudioGalleryEdit);
router.delete('/galleries/:id/edits/:editId', deleteAdminStudioGalleryEdit);
export default router;
