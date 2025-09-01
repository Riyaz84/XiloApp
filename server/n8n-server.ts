import { spawn, ChildProcess } from 'child_process';
import path from 'path';

class N8nManager {
  private n8nProcess: ChildProcess | null = null;
  private isStarting = false;
  private startTime: number = 0;

  async startN8n(): Promise<boolean> {
    if (this.isStarting) {
      console.log('n8n is already starting, please wait...');
      return false;
    }

    if (this.n8nProcess) {
      console.log('n8n is already running');
      return true;
    }

    try {
      this.isStarting = true;
      this.startTime = Date.now();
      console.log('Starting local n8n instance on port 5678...');
      
      // Start n8n with simplified configuration for Replit
      this.n8nProcess = spawn('npx', ['n8n', 'start'], {
        env: {
          ...process.env,
          N8N_HOST: '0.0.0.0',
          N8N_PORT: '5678',
          N8N_PROTOCOL: 'http',
          DB_TYPE: 'sqlite',
          DB_SQLITE_DATABASE: path.join(process.cwd(), 'n8n-data', 'database.sqlite'),
          DB_SQLITE_POOL_SIZE: '3',
          N8N_USER_FOLDER: path.join(process.cwd(), 'n8n-data'),
          N8N_BASIC_AUTH_ACTIVE: 'false',
          N8N_SECURE_COOKIE: 'false',
          N8N_PERSONALIZATION_ENABLED: 'false',
          N8N_DIAGNOSTICS_ENABLED: 'false',
          N8N_VERSION_NOTIFICATIONS_ENABLED: 'false',
          N8N_TEMPLATES_ENABLED: 'false',
          N8N_ONBOARDING_FLOW_DISABLED: 'true',
          N8N_RUNNERS_ENABLED: 'false',
          N8N_LICENSE_AUTO_RENEWAL_ENABLED: 'false',
          GENERIC_TIMEZONE: 'UTC',
          NODE_ENV: 'development',
          N8N_LOG_LEVEL: 'warn',
          N8N_DISABLE_PRODUCTION_MAIN_PROCESS: 'true',
          N8N_INSIGHTS_ENABLED: 'false'
        },
        stdio: ['ignore', 'pipe', 'pipe'],
        detached: false
      });

      this.n8nProcess.stdout?.on('data', (data) => {
        const output = data.toString().trim();
        if (output) {
          console.log(`[n8n] ${output}`);
          // Check for startup completion messages
          if (output.includes('Editor is now accessible') || output.includes('Server is now running')) {
            console.log('n8n server is ready!');
          }
        }
      });

      this.n8nProcess.stderr?.on('data', (data) => {
        const output = data.toString().trim();
        if (output && !output.includes('ExperimentalWarning') && !output.includes('DeprecationWarning')) {
          console.log(`[n8n info] ${output}`);
        }
      });

      this.n8nProcess.on('exit', (code) => {
        console.log(`n8n process exited with code ${code}`);
        this.n8nProcess = null;
        this.isStarting = false;
      });

      this.n8nProcess.on('error', (error) => {
        console.error('Failed to start n8n:', error);
        this.n8nProcess = null;
        this.isStarting = false;
      });

      // Don't wait synchronously, let it start in background
      this.isStarting = false;
      console.log('n8n startup initiated, it will be ready in 30-60 seconds...');
      
      return true;
    } catch (error) {
      console.error('Error starting n8n:', error);
      this.isStarting = false;
      return false;
    }
  }

  async stopN8n(): Promise<void> {
    if (this.n8nProcess) {
      console.log('Stopping n8n...');
      this.n8nProcess.kill('SIGTERM');
      this.n8nProcess = null;
    }
  }

  isRunning(): boolean {
    return this.n8nProcess !== null && !this.n8nProcess.killed;
  }

  async getStatus(): Promise<{ running: boolean; port: number; url: string }> {
    return {
      running: this.isRunning(),
      port: 5678,
      url: 'http://localhost:5678'
    };
  }

  async executeWorkflow(workflowId: string, data: any = {}): Promise<any> {
    if (!this.isRunning()) {
      throw new Error('n8n is not running');
    }

    try {
      // In a real implementation, this would make HTTP requests to n8n's API
      // For now, we'll simulate workflow execution
      console.log(`Executing n8n workflow: ${workflowId} with data:`, data);
      
      return {
        success: true,
        executionId: `exec_${Date.now()}`,
        workflowId,
        data,
        status: 'completed'
      };
    } catch (error) {
      console.error('Error executing workflow:', error);
      throw error;
    }
  }
}

export const n8nManager = new N8nManager();