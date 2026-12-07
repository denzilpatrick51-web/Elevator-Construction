import { useEffect, useRef, useState } from 'react';
import { portfolioCategories } from '../lib/portfolio';
import { getServiceName, serviceCatalog } from '../lib/services';

const imageFormats = ['image/jpeg', 'image/png', 'image/webp'];
const videoFormats = ['video/mp4', 'video/webm'];
const imageLimit = 10 * 1024 * 1024;
const videoLimit = 100 * 1024 * 1024;
const isValidVideoUrl = (value) => !value.trim()
  || /^https:\/\/.+\.(?:mp4|webm)(?:[?#].*)?$/i.test(value.trim())
  || /^\/api\/project-media\/.+\.(?:mp4|webm)$/i.test(value.trim());

export default function ProjectFormModal({ service, project, portfolio = false, portfolioCategory = '', onClose, onSaved }) {
  const [title, setTitle] = useState(project?.title || '');
  const [selectedService, setSelectedService] = useState(project?.service ? getServiceName(project.service) || project.service : service);
  const [selectedCategory, setSelectedCategory] = useState(project?.category || portfolioCategory);
  const [shortDescription, setShortDescription] = useState(project?.shortDescription || '');
  const [description, setDescription] = useState(project?.description || '');
  const [location, setLocation] = useState(project?.location || '');
  const [year, setYear] = useState(project?.year || '');
  const [clientType, setClientType] = useState(project?.clientType || '');
  const [imageUrls, setImageUrls] = useState(project?.images || []);
  const [imageFiles, setImageFiles] = useState([]);
  const [videoUrl, setVideoUrl] = useState(project?.video || '');
  const [videoFile, setVideoFile] = useState(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const previewUrls = useRef(new Set());
  const hasValidYear = !year || (Number.isInteger(Number(year)) && Number(year) >= 1900 && Number(year) <= 2100);
  const canSubmit = Boolean(
    title.trim()
    && shortDescription.trim()
    && description.trim()
    && imageUrls.length + imageFiles.length > 0
    && imageUrls.length + imageFiles.length <= 30
    && (!portfolio || portfolioCategories.includes(selectedCategory))
    && (portfolio || serviceCatalog.some((item) => item.name === selectedService))
    && hasValidYear
    && isValidVideoUrl(videoUrl),
  );

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [isSaving, onClose]);

  const addImageFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    const invalid = selected.find((file) => !imageFormats.includes(file.type) || file.size > imageLimit);
    if (invalid) {
      setError(invalid.size > imageLimit ? 'Each image must be 15 MB or smaller.' : 'Use JPG, PNG, or WebP images.');
      return;
    }
    if (imageUrls.length + imageFiles.length + selected.length > 30) {
      setError('A project can have up to 30 images.');
      return;
    }
    setError('');
    setImageFiles((current) => [...current, ...selected.map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrls.current.add(preview);
      return { file, preview };
    })]);
  };

  const addVideoFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!videoFormats.includes(file.type) || file.size > videoLimit) {
      setError(file.size > videoLimit ? 'The video must be 100 MB or smaller.' : 'Use an MP4 or WebM video.');
      return;
    }
    if (videoFile?.preview) {
      URL.revokeObjectURL(videoFile.preview);
      previewUrls.current.delete(videoFile.preview);
    }
    const preview = URL.createObjectURL(file);
    previewUrls.current.add(preview);
    setVideoFile({ file, preview });
    setVideoUrl('');
    setError('');
  };

  const uploadFile = async (file, kind, id) => {
    const response = await fetch('/api/project-media', {
      method: 'POST',
      headers: {
        'Content-Type': file.type,
        'X-Upload-Kind': kind,
        'X-Project-Id': id,
        ...(portfolio ? { 'X-Project-Category': selectedCategory } : { 'X-Project-Service': selectedService }),
      },
      body: file,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Unable to upload the project media.');
    return result.url;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!title.trim() || !shortDescription.trim() || !description.trim()) {
      setError('Project title, short description, and project details are required.');
      return;
    }
    if (imageUrls.length + imageFiles.length === 0) {
      setError('Add at least one project image.');
      return;
    }
    if (!isValidVideoUrl(videoUrl)) {
      setError('Use a direct HTTPS MP4 or WebM video URL.');
      return;
    }

    setIsSaving(true);
    const id = project?.id || window.crypto.randomUUID();
    const uploaded = [];
    try {
      for (const item of imageFiles) uploaded.push(await uploadFile(item.file, 'image', id));
      let savedVideo = videoUrl.trim();
      if (videoFile) {
        savedVideo = await uploadFile(videoFile.file, 'video', id);
        uploaded.push(savedVideo);
      }

      const payload = {
        id,
        title,
        shortDescription,
        description,
        location,
        year,
        images: [...imageUrls, ...uploaded.slice(0, imageFiles.length)],
        video: savedVideo,
      };
      if (portfolio) payload.category = selectedCategory;
      else {
        payload.service = selectedService;
        payload.clientType = clientType;
      }
      const response = await fetch(portfolio ? '/api/portfolio-projects' : '/api/projects', {
        method: project ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save the project.');
      onSaved(portfolio
        ? project ? 'Portfolio project updated successfully.' : 'Portfolio project published successfully.'
        : project ? 'Project updated successfully.' : 'Project published successfully.', result.cleanupWarning);
      onClose();
    } catch (submitError) {
      if (uploaded.length) {
        await fetch('/api/project-media', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ urls: uploaded }),
        }).catch(() => {});
      }
      setError(submitError.message || 'Unable to upload the project. Please check the files and try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const removeImageFile = (preview) => {
    URL.revokeObjectURL(preview);
    previewUrls.current.delete(preview);
    setImageFiles((current) => current.filter((item) => item.preview !== preview));
  };

  return (
    <div className="project-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !isSaving && onClose()}>
      <section className="project-form-dialog" role="dialog" aria-modal="true" aria-labelledby="project-form-title">
        <div className="project-modal-header">
          <div>
            <p className="eyebrow">{portfolio ? 'Portfolio management' : selectedService}</p>
            <h2 id="project-form-title">{project ? 'Edit project' : 'Add project'}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} disabled={isSaving} aria-label="Close project form">×</button>
        </div>

        <form className="admin-form project-form" onSubmit={handleSubmit}>
          {portfolio ? (
            <label className="admin-form-group">Category
              <select className="admin-form-input" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} required>
                <option value="" disabled>Select a category</option>
                {portfolioCategories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
            </label>
          ) : (
            <label className="admin-form-group">Service / category
              <select className="admin-form-input" value={selectedService} onChange={(event) => setSelectedService(event.target.value)}>
                {serviceCatalog.map((item) => <option key={item.slug} value={item.name}>{item.name}</option>)}
              </select>
            </label>
          )}
          <label className="admin-form-group">Project title
            <input className="admin-form-input" value={title} onChange={(event) => setTitle(event.target.value)} maxLength="160" required />
          </label>
          <label className="admin-form-group">Short description
            <input className="admin-form-input" value={shortDescription} onChange={(event) => setShortDescription(event.target.value)} maxLength="300" required />
          </label>
          <label className="admin-form-group">Full project description
            <textarea className="admin-form-textarea" rows="5" value={description} onChange={(event) => setDescription(event.target.value)} maxLength="10000" required />
          </label>
          <div className="project-form-meta">
            <label className="admin-form-group">Location
              <input className="admin-form-input" value={location} onChange={(event) => setLocation(event.target.value)} maxLength="160" />
            </label>
            <label className="admin-form-group">Project year
              <input className="admin-form-input" type="number" min="1900" max="2100" value={year} onChange={(event) => setYear(event.target.value)} />
            </label>
            {!portfolio && <label className="admin-form-group">Client / project type
              <input className="admin-form-input" value={clientType} onChange={(event) => setClientType(event.target.value)} maxLength="160" />
            </label>}
          </div>

          <div className="admin-form-group">
            <span className="admin-form-label">Project images</span>
            <label className="button secondary project-upload-button">
              Upload images
              <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple onChange={addImageFiles} />
            </label>
            <p className="project-form-hint">JPG, JPEG, PNG, or WebP. Up to 10 MB each.</p>
            {(imageUrls.length > 0 || imageFiles.length > 0) && (
              <div className="project-media-preview-grid">
                {imageUrls.map((url, index) => (
                  <div className="project-media-preview" key={`${url}-${index}`}>
                    <img src={url} alt={`Project image ${index + 1}`} />
                    <button type="button" onClick={() => setImageUrls((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`Remove project image ${index + 1}`}>×</button>
                  </div>
                ))}
                {imageFiles.map((item, index) => (
                  <div className="project-media-preview" key={item.preview}>
                    <img src={item.preview} alt={`New project image ${index + 1}`} />
                    <button type="button" onClick={() => removeImageFile(item.preview)} aria-label={`Remove new image ${index + 1}`}>×</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="admin-form-group">
            <span className="admin-form-label">Project video</span>
            <label className="button secondary project-upload-button">
              Upload video
              <input type="file" accept="video/mp4,video/webm" onChange={addVideoFile} />
            </label>
            <label className="admin-form-group">Or add a video URL
              <input className="admin-form-input" type="url" value={videoUrl.startsWith('/api/project-media/') ? '' : videoUrl} onChange={(event) => { setVideoUrl(event.target.value); setVideoFile(null); }} placeholder="https://…" />
            </label>
            {videoFile && <video className="project-video-preview" src={videoFile.preview} controls />}
            {!videoFile && videoUrl && /\.(mp4|webm)(?:[?#]|$)/i.test(videoUrl) && <video className="project-video-preview" src={videoUrl} controls preload="metadata" />}
            {!videoFile && videoUrl && !/\.(mp4|webm)(?:[?#]|$)/i.test(videoUrl) && <p className="project-form-hint">Use a direct HTTPS MP4 or WebM video URL.</p>}
            {(videoFile || videoUrl) && <button type="button" className="button secondary project-upload-button" onClick={() => { setVideoFile(null); setVideoUrl(''); }}>Remove video</button>}
            <p className="project-form-hint">MP4 or WebM. Up to 100 MB.</p>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          <p className="project-form-hint">Required: category, title, short and full descriptions, and at least one image. Location, year, and video are optional.</p>
          <div className="project-form-actions">
            <button className="button primary" type="submit" disabled={isSaving || !canSubmit}>{isSaving ? 'Saving project…' : project ? 'Save Changes' : 'Save & Publish Project'}</button>
            <button className="button secondary" type="button" onClick={onClose} disabled={isSaving}>Cancel</button>
          </div>
        </form>
      </section>
    </div>
  );
}