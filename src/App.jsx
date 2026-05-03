import { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [activeTab, setActiveTab] = useState('cleaner');
  const [systemInfo, setSystemInfo] = useState(null);
  const [tempFiles, setTempFiles] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState(new Set());
  const [scanning, setScanning] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  const [downloadsFiles, setDownloadsFiles] = useState([]);
  const [organizedFiles, setOrganizedFiles] = useState([]);
  const [organizing, setOrganizing] = useState(false);

  // Progress states
  const [progress, setProgress] = useState({ current: 0, total: 0, message: '' });
  const [showProgress, setShowProgress] = useState(false);

  useEffect(() => {
    loadSystemInfo();
  }, []);

  const loadSystemInfo = async () => {
    if (window.electronAPI) {
      const info = await window.electronAPI.getSystemInfo();
      setSystemInfo(info);
    }
  };

  const scanTempFiles = async () => {
    setScanning(true);
    setShowProgress(true);
    setProgress({ current: 0, total: 100, message: 'Scanning temporary files...' });
    if (window.electronAPI) {
      const files = await window.electronAPI.getTempFiles();
      setTempFiles(files);
      setProgress({ current: 100, total: 100, message: `${files.length} files found!` });
    }
    setTimeout(() => {
      setScanning(false);
      setShowProgress(false);
    }, 500);
  };

  const toggleFileSelection = (filePath) => {
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(filePath)) {
      newSelected.delete(filePath);
    } else {
      newSelected.add(filePath);
    }
    setSelectedFiles(newSelected);
  };

  const selectAllFiles = () => {
    setSelectedFiles(new Set(tempFiles.map(f => f.path)));
  };

  const deselectAllFiles = () => {
    setSelectedFiles(new Set());
  };

  const cleanFiles = async () => {
    setCleaning(true);
    setShowProgress(true);
    const filesToDelete = Array.from(selectedFiles);
    setProgress({ current: 0, total: filesToDelete.length, message: 'Deleting files...' });

    if (window.electronAPI) {
      const result = await window.electronAPI.deleteFiles(filesToDelete);

      // Show progress during deletion
      for (let i = 0; i < filesToDelete.length; i++) {
        setProgress({
          current: i + 1,
          total: filesToDelete.length,
          message: `Deleting file ${i + 1} of ${filesToDelete.length}...`
        });
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      setProgress({ current: filesToDelete.length, total: filesToDelete.length, message: `${result.deleted} files deleted!` });

      setTimeout(() => {
        alert(`Done! ${result.deleted} files deleted. ${result.errors} errors.`);
        setSelectedFiles(new Set());
        setCleaning(false);
        setShowProgress(false);
        scanTempFiles();
      }, 500);
    }
  };

  const scanDownloads = async () => {
    setScanning(true);
    setShowProgress(true);
    setProgress({ current: 0, total: 100, message: 'Scanning Downloads folder...' });
    if (window.electronAPI) {
      const downloadsPath = await window.electronAPI.getDownloadsFolder();
      const files = await window.electronAPI.getFilesInFolder(downloadsPath);
      setDownloadsFiles(files);
      setProgress({ current: 100, total: 100, message: `${files.length} files found!` });
    }
    setTimeout(() => {
      setScanning(false);
      setShowProgress(false);
    }, 500);
  };

  const organizeDownloads = async () => {
    setOrganizing(true);
    setShowProgress(true);
    const filesToOrganize = downloadsFiles.filter(f => {
      const ext = f.extension;
      return ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.odt', '.mp4', '.avi', '.mkv', '.mov', '.wmv', '.mp3', '.wav', '.flac', '.ogg', '.exe', '.msi', '.zip', '.rar', '.7z'].includes(ext);
    });

    setProgress({ current: 0, total: filesToOrganize.length, message: 'Organizing files...' });

    if (window.electronAPI) {
      const downloadsPath = await window.electronAPI.getDownloadsFolder();
      const organized = [];

      for (let i = 0; i < filesToOrganize.length; i++) {
        const file = filesToOrganize[i];
        let targetFolder = downloadsPath;
        let category = '';

        // Determine category based on extension
        const ext = file.extension;
        if (['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg'].includes(ext)) {
          targetFolder = `${downloadsPath}\\Images`;
          category = 'Images';
        } else if (['.pdf', '.doc', '.docx', '.xls', '.xlsx', '.txt', '.odt'].includes(ext)) {
          targetFolder = `${downloadsPath}\\Documents`;
          category = 'Documents';
        } else if (['.mp4', '.avi', '.mkv', '.mov', '.wmv'].includes(ext)) {
          targetFolder = `${downloadsPath}\\Videos`;
          category = 'Videos';
        } else if (['.mp3', '.wav', '.flac', '.ogg'].includes(ext)) {
          targetFolder = `${downloadsPath}\\Music`;
          category = 'Music';
        } else if (['.exe', '.msi', '.zip', '.rar', '.7z'].includes(ext)) {
          targetFolder = `${downloadsPath}\\Installers`;
          category = 'Installers';
        }

        setProgress({
          current: i + 1,
          total: filesToOrganize.length,
          message: `Organizing: ${file.name}`
        });

        if (category && file.path !== targetFolder) {
          const result = await window.electronAPI.organizeFile(file.path, targetFolder);
          if (result.success) {
            organized.push({ ...file, category, newPath: result.path });
          }
        }
      }

      setProgress({ current: filesToOrganize.length, total: filesToOrganize.length, message: `${organized.length} files organized!` });

      setTimeout(() => {
        setOrganizedFiles(organized);
        alert(`Done! ${organized.length} files organized.`);
        setOrganizing(false);
        setShowProgress(false);
        scanDownloads();
      }, 500);
    }
  };

  const openFolder = async () => {
    if (window.electronAPI) {
      const path = await window.electronAPI.getDownloadsFolder();
      await window.electronAPI.openFolder(path);
    }
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>🇺🇾 PC Cleaner & Organizer</h1>
        <p className="subtitle">Clean and organize your PC in 3 clicks</p>
      </header>

      <nav className="tabs">
        <button
          className={`tab ${activeTab === 'cleaner' ? 'active' : ''}`}
          onClick={() => setActiveTab('cleaner')}
        >
          🧹 Cleaner
        </button>
        <button
          className={`tab ${activeTab === 'organizer' ? 'active' : ''}`}
          onClick={() => setActiveTab('organizer')}
        >
          📁 Organizer
        </button>
        <button
          className={`tab ${activeTab === 'info' ? 'active' : ''}`}
          onClick={() => setActiveTab('info')}
        >
          ℹ️ System
        </button>
      </nav>

      <main className="content">
        {showProgress && (
          <div className="progress-overlay">
            <div className="progress-container">
              <div className="progress-header">
                <span className="progress-message">{progress.message}</span>
                <span className="progress-percentage">
                  {progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0}%
                </span>
              </div>
              <div className="progress-bar-bg">
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%`
                  }}
                />
              </div>
              <div className="progress-details">
                {progress.current} of {progress.total}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'cleaner' && (
          <div className="tab-content">
            <div className="info-box">
              <h3>Temporary Files</h3>
              <p>Temporary files take up unnecessary space and can slow down your PC.</p>
            </div>

            {tempFiles.length > 0 && (
              <div className="selection-info">
                <span>{selectedFiles.size} of {tempFiles.length} files selected</span>
                <span className="size">
                  {Array.from(selectedFiles).reduce((acc, path) => {
                    const file = tempFiles.find(f => f.path === path);
                    return acc + (file?.size || 0);
                  }, 0) > 0 &&
                    `${(Array.from(selectedFiles).reduce((acc, path) => {
                      const file = tempFiles.find(f => f.path === path);
                      return acc + (file?.size || 0);
                    }, 0) / 1024 / 1024).toFixed(2)} MB`
                  }
                </span>
              </div>
            )}

            <div className="actions">
              {!tempFiles.length ? (
                <button
                  className="btn btn-primary"
                  onClick={scanTempFiles}
                  disabled={scanning}
                >
                  {scanning ? 'Scanning...' : '🔍 Scan temporary files'}
                </button>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={selectAllFiles}>
                    Select all
                  </button>
                  <button className="btn btn-secondary" onClick={deselectAllFiles}>
                    Deselect all
                  </button>
                  <button
                    className="btn btn-danger"
                    onClick={cleanFiles}
                    disabled={selectedFiles.size === 0 || cleaning}
                  >
                    {cleaning ? 'Cleaning...' : `🗑️ Delete ${selectedFiles.size} files`}
                  </button>
                </>
              )}
            </div>

            {tempFiles.length > 0 && (
              <div className="file-list">
                {tempFiles.map((file) => (
                  <div
                    key={file.path}
                    className={`file-item ${selectedFiles.has(file.path) ? 'selected' : ''}`}
                    onClick={() => toggleFileSelection(file.path)}
                  >
                    <input
                      type="checkbox"
                      checked={selectedFiles.has(file.path)}
                      onChange={() => toggleFileSelection(file.path)}
                    />
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">
                      {(file.size / 1024).toFixed(2)} KB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'organizer' && (
          <div className="tab-content">
            <div className="info-box">
              <h3>Downloads Organizer</h3>
              <p>Automatically organize your Downloads folder into categories: Images, Documents, Videos, Music and Installers.</p>
            </div>

            {downloadsFiles.length > 0 && (
              <div className="stats">
                <span>{downloadsFiles.length} files found</span>
              </div>
            )}

            <div className="actions">
              {!downloadsFiles.length ? (
                <button
                  className="btn btn-primary"
                  onClick={scanDownloads}
                  disabled={scanning}
                >
                  {scanning ? 'Scanning...' : '🔍 Scan Downloads'}
                </button>
              ) : (
                <>
                  <button className="btn btn-secondary" onClick={scanDownloads}>
                    🔄 Rescan
                  </button>
                  <button className="btn btn-secondary" onClick={openFolder}>
                    📂 Open folder
                  </button>
                  <button
                    className="btn btn-success"
                    onClick={organizeDownloads}
                    disabled={organizing}
                  >
                    {organizing ? 'Organizing...' : '📁 Organize files'}
                  </button>
                </>
              )}
            </div>

            {organizedFiles.length > 0 && (
              <div className="organized-list">
                <h4>Files organized:</h4>
                {organizedFiles.map((file, index) => (
                  <div key={index} className="organized-item">
                    <span className="category">{file.category}</span>
                    <span className="file-name">{file.name}</span>
                  </div>
                ))}
              </div>
            )}

            {downloadsFiles.length > 0 && (
              <div className="file-list">
                <h4>Files in Downloads:</h4>
                {downloadsFiles.map((file) => (
                  <div key={file.path} className="file-item-small">
                    <span className="file-extension">{file.extension}</span>
                    <span className="file-name">{file.name}</span>
                    <span className="file-size">
                      {(file.size / 1024).toFixed(2)} KB
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'info' && (
          <div className="tab-content">
            <div className="info-grid">
              {systemInfo && (
                <>
                  <div className="info-card">
                    <h4>System</h4>
                    <p><strong>Platform:</strong> {systemInfo.platform}</p>
                    <p><strong>Architecture:</strong> {systemInfo.arch}</p>
                    <p><strong>Hostname:</strong> {systemInfo.hostname}</p>
                  </div>

                  <div className="info-card">
                    <h4>Memory</h4>
                    <p><strong>Total:</strong> {systemInfo.totalmem} GB</p>
                    <p><strong>Free:</strong> {systemInfo.freemem} GB</p>
                    <p><strong>Used:</strong> {(systemInfo.totalmem - systemInfo.freemem).toFixed(1)} GB</p>
                  </div>

                  <div className="info-card">
                    <h4>Folders</h4>
                    <p><strong>Home:</strong> {systemInfo.homedir}</p>
                    <p><strong>Temp:</strong> {systemInfo.tmpdir}</p>
                  </div>
                </>
              )}
            </div>

            <div className="info-box">
              <h3>About PC Cleaner</h3>
              <p>This application was designed for users who need a simple and secure solution to clean and organize their PCs.</p>
              <ul>
                <li>✅ No ads or malware</li>
                <li>✅ 100% English interface</li>
                <li>✅ Simple 3-click interface</li>
                <li>✅ Free</li>
              </ul>
            </div>

            <div className="social-section">
              <h3>👨‍💻 Connect with the Developer</h3>
              <p>Follow me on social media for more projects and tech content:</p>
              <div className="social-grid">
                <a href="https://github.com/RakkoTV" target="_blank" rel="noopener noreferrer" className="social-card github">
                  <span className="social-icon">🐙</span>
                  <span className="social-name">GitHub</span>
                  <span className="social-handle">@RakkoTV</span>
                  <span className="social-stats">⭐ 3 Stars</span>
                </a>

                <a href="https://www.linkedin.com/in/ramiro-silva/" target="_blank" rel="noopener noreferrer" className="social-card linkedin">
                  <span className="social-icon">💼</span>
                  <span className="social-name">LinkedIn</span>
                  <span className="social-handle">@ramiro-silva</span>
                  <span className="social-stats">👥 449 contacts</span>
                </a>

                <a href="https://www.instagram.com/Rakko.Tech" target="_blank" rel="noopener noreferrer" className="social-card instagram">
                  <span className="social-icon">📸</span>
                  <span className="social-name">Instagram</span>
                  <span className="social-handle">@Rakko.Tech</span>
                  <span className="social-stats">👥 6666 followers</span>
                </a>

                <a href="https://www.twitch.tv/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card twitch">
                  <span className="social-icon">🎮</span>
                  <span className="social-name">Twitch</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 8800 followers</span>
                </a>

                <a href="https://www.x.com/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card x">
                  <span className="social-icon">✖️</span>
                  <span className="social-name">X</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 245 followers</span>
                </a>

                <a href="https://www.threads.net/@rakko.tech" target="_blank" rel="noopener noreferrer" className="social-card threads">
                  <span className="social-icon">🧵</span>
                  <span className="social-name">Threads</span>
                  <span className="social-handle">@rakko.tech</span>
                  <span className="social-stats">👥 125 followers</span>
                </a>

                <a href="https://bsky.app/profile/rakkotech.bsky.social" target="_blank" rel="noopener noreferrer" className="social-card bluesky">
                  <span className="social-icon">🦋</span>
                  <span className="social-name">BlueSky</span>
                  <span className="social-handle">@rakkotech.bsky.social</span>
                  <span className="social-stats">👥 2 followers</span>
                </a>

                <a href="https://www.facebook.com/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card facebook">
                  <span className="social-icon">👍</span>
                  <span className="social-name">Facebook</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 2100 followers</span>
                </a>

                <a href="https://www.youtube.com/@RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card youtube">
                  <span className="social-icon">📺</span>
                  <span className="social-name">YouTube</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 131 subscribers</span>
                </a>

                <a href="https://www.tiktok.com/RakkoTech" target="_blank" rel="noopener noreferrer" className="social-card tiktok">
                  <span className="social-icon">🎵</span>
                  <span className="social-name">TikTok</span>
                  <span className="social-handle">@RakkoTech</span>
                  <span className="social-stats">👥 35 followers</span>
                </a>

                <a href="https://kick.com/rakkotech/about" target="_blank" rel="noopener noreferrer" className="social-card kick">
                  <span className="social-icon">⚽</span>
                  <span className="social-name">Kick</span>
                  <span className="social-handle">@rakkotech</span>
                  <span className="social-stats">👥 0 followers</span>
                </a>
              </div>

              <div className="donation-section">
                <h4>❤️ Support the project</h4>
                <p>If you like this application, consider making a donation to continue development:</p>
                <a
                  href="https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=ramiro.silva.1993%40gmail.com&item_name=PC+Cleaner+Donation&currency_code=USD"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="donation-button"
                >
                  <span className="donation-icon">💳</span>
                  <span className="donation-text">Donate with PayPal</span>
                  <span className="donation-heart">❤️</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
