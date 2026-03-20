const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

class BackupService {
    constructor() {
        this.backupDir = path.join(__dirname, '../../backups');
        this.stateDir = path.join(__dirname, '../../state');
        this.config = require('../../config/config.json');
        this.maxBackups = this.config.backup?.maxBackups || 10;
        this.backupInterval = this.config.backup?.interval || 3600000; // 1 hour
        this.autoBackupEnabled = this.config.backup?.autoBackup || false;
        
        this.init();
    }

    async init() {
        try {
            await fs.mkdir(this.backupDir, { recursive: true });
            await fs.mkdir(this.stateDir, { recursive: true });
            
            if (this.autoBackupEnabled) {
                this.startAutoBackup();
            }
            
            logger.info('Backup service initialized');
        } catch (error) {
            logger.error('Failed to initialize backup service:', error);
            throw error;
        }
    }

    async backupState(stateName, stateData) {
        try {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const backupId = `${stateName}-${timestamp}-${uuidv4().slice(0, 8)}`;
            const backupPath = path.join(this.backupDir, `${backupId}.json`);
            
            const backupData = {
                id: backupId,
                stateName,
                timestamp: new Date().toISOString(),
                data: stateData,
                version: this.config.version || '1.0.0'
            };
            
            await fs.writeFile(backupPath, JSON.stringify(backupData, null, 2));
            
            await this.cleanupOldBackups();
            
            logger.info(`Backup created: ${backupId}`);
            return backupId;
        } catch (error) {
            logger.error('Failed to create backup:', error);
            throw error;
        }
    }

    async restoreState(backupId) {
        try {
            const backupPath = path.join(this.backupDir, `${backupId}.json`);
            
            if (!await this.backupExists(backupId)) {
                throw new Error(`Backup ${backupId} not found`);
            }
            
            const backupData = await fs.readFile(backupPath, 'utf8');
            const backup = JSON.parse(backupData);
            
            if (!this.validateBackup(backup)) {
                throw new Error(`Backup ${backupId} is corrupted or invalid`);
            }
            
            const statePath = path.join(this.stateDir, `${backup.stateName}.json`);
            await fs.writeFile(statePath, JSON.stringify(backup.data, null, 2));
            
            logger.info(`State restored from backup: ${backupId}`);
            return backup.data;
        } catch (error) {
            logger.error('Failed to restore state:', error);
            throw error;
        }
    }

    async listBackups(stateName = null) {
        try {
            const files = await fs.readdir(this.backupDir);
            const backups = [];
            
            for (const file of files) {
                if (file.endsWith('.json')) {
                    const backupData = await fs.readFile(path.join(this.backupDir, file), 'utf8');
                    const backup = JSON.parse(backupData);
                    
                    if (!stateName || backup.stateName === stateName) {
                        backups.push(backup);
                    }
                }
            }
            
            return backups.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        } catch (error) {
            logger.error('Failed to list backups:', error);
            throw error;
        }
    }

    async backupExists(backupId) {
        try {
            const backupPath = path.join(this.backupDir, `${backupId}.json`);
            await fs.access(backupPath);
            return true;
        } catch {
            return false;
        }
    }

    async validateBackup(backup) {
        try {
            if (!backup || !backup.id || !backup.stateName || !backup.timestamp || !backup.data) {
                return false;
            }
            
            const timestamp = new Date(backup.timestamp);
            if (isNaN(timestamp.getTime())) {
                return false;
            }
            
            return true;
        } catch (error) {
            logger.error('Backup validation failed:', error);
            return false;
        }
    }

    async cleanupOldBackups() {
        try {
            const backups = await this.listBackups();
            
            if (backups.length > this.maxBackups) {
                const toDelete = backups.slice(this.maxBackups);
                
                for (const backup of toDelete) {
                    const backupPath = path.join(this.backupDir, `${backup.id}.json`);
                    await fs.unlink(backupPath);
                    logger.info(`Deleted old backup: ${backup.id}`);
                }
            }
        } catch (error) {
            logger.error('Failed to cleanup old backups:', error);
        }
    }

    startAutoBackup() {
        if (this.autoBackupInterval) {
            clearInterval(this.autoBackupInterval);
        }
        
        this.autoBackupInterval = setInterval(async () => {
            try {
                await this.performAutoBackup();
            } catch (error) {
                logger.error('Auto backup failed:', error);
            }
        }, this.backupInterval);
        
        logger.info('Auto backup started');
    }

    async performAutoBackup() {
        try {
            const stateFiles = await fs.readdir(this.stateDir);
            
            for (const file of stateFiles) {
                if (file.endsWith('.json')) {
                    const statePath = path.join(this.stateDir, file);
                    const stateData = await fs.readFile(statePath, 'utf8');
                    const stateName = file.replace('.json', '');
                    
                    await this.backupState(stateName, JSON.parse(stateData));
                }
            }
            
            logger.info('Auto backup completed');
        } catch (error) {
            logger.error('Auto backup failed:', error);
            throw error;
        }
    }

    async getState(stateName) {
        try {
            const statePath = path.join(this.stateDir, `${stateName}.json`);
            
            try {
                const stateData = await fs.readFile(statePath, 'utf8');
                return JSON.parse(stateData);
            } catch {
                return null;
            }
        } catch (error) {
            logger.error('Failed to get state:', error);
            throw error;
        }
    }

    async saveState(stateName, stateData) {
        try {
            const statePath = path.join(this.stateDir, `${stateName}.json`);
            await fs.writeFile(statePath, JSON.stringify(stateData, null, 2));
            
            if (this.autoBackupEnabled) {
                await this.backupState(stateName, stateData);
            }
            
            logger.info(`State saved: ${stateName}`);
            return true;
        } catch (error) {
            logger.error('Failed to save state:', error);
            throw error;
        }
    }

    async recoverLatestState(stateName) {
        try {
            const backups = await this.listBackups(stateName);
            
            if (backups.length === 0) {
                throw new Error(`No backups found for state: ${stateName}`);
            }
            
            const latestBackup = backups[0];
            return await this.restoreState(latestBackup.id);
        } catch (error) {
            logger.error('Failed to recover latest state:', error);
            throw error;
        }
    }

    async verifyBackupIntegrity() {
        try {
            const backups = await this.listBackups();
            const results = [];
            
            for (const backup of backups) {
                const isValid = await this.validateBackup(backup);
                results.push({
                    id: backup.id,
                    stateName: backup.stateName,
                    timestamp: backup.timestamp,
                    valid: isValid
                });
            }
            
            return results;
        } catch (error) {
            logger.error('Failed to verify backup integrity:', error);
            throw error;
        }
    }

    async getBackupStats() {
        try {
            const backups = await this.listBackups();
            const states = {};
            
            for (const backup of backups) {
                if (!states[backup.stateName]) {
                    states[backup.stateName] = {
                        name: backup.stateName,
                        count: 0,
                        latest: null,
                        size: 0
                    };
                }
                
                states[backup.stateName].count++;
                
                if (!states[backup.stateName].latest || 
                    new Date(backup.timestamp) > new Date(states[backup.stateName].latest)) {
                    states[backup.stateName].latest = backup.timestamp;
                }
                
                const backupPath = path.join(this.backupDir, `${backup.id}.json`);
                const stats = await fs.stat(backupPath);
                states[backup.stateName].size += stats.size;
            }
            
            return {
                totalBackups: backups.length,
                states: Object.values(states),
                backupDir: this.backupDir,
                stateDir: this.stateDir
            };
        } catch (error) {
            logger.error('Failed to get backup stats:', error);
            throw error;
        }
    }

    async deleteBackup(backupId) {
        try {
            if (!await this.backupExists(backupId)) {
                throw new Error(`Backup ${backupId} not found`);
            }
            
            const backupPath = path.join(this.backupDir, `${backupId}.json`);
            await fs.unlink(backupPath);
            
            logger.info(`Backup deleted: ${backupId}`);
            return true;
        } catch (error) {
            logger.error('Failed to delete backup:', error);
            throw error;
        }
    }

    async deleteAllBackups(stateName = null) {
        try {
            const backups = await this.listBackups(stateName);
            
            for (const backup of backups) {
                const backupPath = path.join(this.backupDir, `${backup.id}.json`);
                await fs.unlink(backupPath);
                logger.info(`Deleted backup: ${backup.id}`);
            }
            
            return backups.length;
        } catch (error) {
            logger.error('Failed to delete all backups:', error);
            throw error;
        }
    }
}

module.exports = BackupService;