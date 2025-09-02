import { Router } from "express";
import { db } from "../db";
import { didNumbers, callLogs, smsMessages, asteriskConfigs } from "@shared/schema";
import { eq, desc, and } from "drizzle-orm";
import { insertDidNumberSchema, insertCallLogSchema, insertSmsMessageSchema, insertAsteriskConfigSchema } from "@shared/schema";

const router = Router();

// DIDx.net API configuration
const DIDX_API_BASE = "https://api.didx.net/v1";
const DIDX_API_KEY = process.env.DIDX_API_KEY;
const DIDX_API_SECRET = process.env.DIDX_API_SECRET;

// DIDx.net API helper functions
class DIDxAPI {
  private apiKey: string;
  private apiSecret: string;
  private baseUrl: string;

  constructor(apiKey: string, apiSecret: string, baseUrl = DIDX_API_BASE) {
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.baseUrl = baseUrl;
  }

  private async makeRequest(method: string, endpoint: string, data?: any) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const body = data ? JSON.stringify(data) : '';
    
    // In a real implementation, you would generate HMAC signature here
    // For now, using basic auth approach
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.apiKey}`,
      'X-Timestamp': timestamp,
    };

    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        method,
        headers,
        body: data ? body : undefined
      });

      if (!response.ok) {
        throw new Error(`DIDx API Error: ${response.status} ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('DIDx API Error:', error);
      throw error;
    }
  }

  async searchNumbers(country: string, areaCode?: string) {
    const params = new URLSearchParams({ country });
    if (areaCode) params.append('area_code', areaCode);
    
    return this.makeRequest('GET', `/numbers/search?${params.toString()}`);
  }

  async purchaseNumber(numberId: string, destination: string) {
    return this.makeRequest('POST', '/numbers/purchase', {
      number_id: numberId,
      destination
    });
  }

  async getAccountBalance() {
    return this.makeRequest('GET', '/account/balance');
  }

  async configureNumber(numberId: string, config: any) {
    return this.makeRequest('PUT', `/numbers/${numberId}/config`, config);
  }
}

// Initialize DIDx API (will be null if credentials not provided)
const didxAPI = DIDX_API_KEY && DIDX_API_SECRET ? new DIDxAPI(DIDX_API_KEY, DIDX_API_SECRET) : null;

// Get all DID numbers for user
router.get("/did-numbers", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const numbers = await db
      .select()
      .from(didNumbers)
      .where(eq(didNumbers.userId, userId))
      .orderBy(desc(didNumbers.createdAt));

    res.json(numbers);
  } catch (error) {
    console.error("Get DID numbers error:", error);
    res.status(500).json({ error: "Failed to fetch DID numbers" });
  }
});

// Search available DID numbers
router.get("/numbers/search", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { country, area_code } = req.query;

    if (!didxAPI) {
      // Return mock data if DIDx API not configured
      const mockNumbers = [
        {
          id: "mock_1",
          number: "+1234567890",
          country: "US",
          area_code: "123",
          monthly_price: 295, // $2.95 in cents
          setup_fee: 0,
          features: ["voice", "sms"]
        },
        {
          id: "mock_2", 
          number: "+1234567891",
          country: "US",
          area_code: "123",
          monthly_price: 295,
          setup_fee: 500,
          features: ["voice", "sms", "fax"]
        }
      ];
      
      return res.json({ numbers: mockNumbers });
    }

    const result = await didxAPI.searchNumbers(country, area_code);
    res.json(result);
  } catch (error) {
    console.error("Search numbers error:", error);
    res.status(500).json({ error: "Failed to search available numbers" });
  }
});

// Purchase DID number
router.post("/numbers/purchase", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { numberId, number, country, areaCode, monthlyPrice, setupFee, destination } = req.body;

    // For mock implementation, skip actual API call
    let didxId = numberId;
    
    if (didxAPI && !numberId.startsWith('mock_')) {
      const result = await didxAPI.purchaseNumber(numberId, destination);
      didxId = result.did_id;
    }

    // Save to database
    const didData = insertDidNumberSchema.parse({
      userId,
      phoneNumber: number,
      countryCode: country,
      areaCode,
      didxId,
      sipDestination: destination,
      monthlyPrice: parseInt(monthlyPrice),
      setupFee: parseInt(setupFee),
      features: ['voice', 'sms'],
      isActive: 1
    });

    const [created] = await db
      .insert(didNumbers)
      .values(didData)
      .returning();

    res.status(201).json(created);
  } catch (error) {
    console.error("Purchase number error:", error);
    res.status(500).json({ error: "Failed to purchase number" });
  }
});

// Make a call
router.post("/calls", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { fromNumber, toNumber, didNumberId } = req.body;

    // Validate DID number belongs to user
    const didNumber = await db
      .select()
      .from(didNumbers)
      .where(and(eq(didNumbers.id, didNumberId), eq(didNumbers.userId, userId)))
      .limit(1);

    if (!didNumber.length) {
      return res.status(400).json({ error: "Invalid DID number" });
    }

    // For demonstration, create a call log entry immediately
    // In a real implementation, this would interface with Asterisk
    const callData = insertCallLogSchema.parse({
      userId,
      didNumberId,
      direction: "outbound",
      fromNumber,
      toNumber,
      duration: 0,
      status: "dialing",
      cost: 0,
      callId: `call_${Date.now()}`
    });

    const [callLog] = await db
      .insert(callLogs)
      .values(callData)
      .returning();

    // Simulate call progression
    setTimeout(async () => {
      await db
        .update(callLogs)
        .set({ 
          status: "connected",
          startTime: new Date(),
        })
        .where(eq(callLogs.id, callLog.id));
    }, 2000);

    res.status(201).json({
      callId: callLog.callId,
      status: "initiated",
      message: "Call initiated successfully"
    });
  } catch (error) {
    console.error("Make call error:", error);
    res.status(500).json({ error: "Failed to initiate call" });
  }
});

// End a call
router.put("/calls/:callId/end", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { callId } = req.params;
    const { duration } = req.body;

    // Update call log
    const [updated] = await db
      .update(callLogs)
      .set({
        status: "completed",
        duration: duration || 0,
        endTime: new Date(),
        cost: Math.ceil((duration || 0) * 0.02 * 100), // 2 cents per minute
      })
      .where(and(eq(callLogs.callId, callId), eq(callLogs.userId, userId)))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: "Call not found" });
    }

    res.json({ message: "Call ended successfully", callLog: updated });
  } catch (error) {
    console.error("End call error:", error);
    res.status(500).json({ error: "Failed to end call" });
  }
});

// Send SMS
router.post("/sms", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { fromNumber, toNumber, message, didNumberId } = req.body;

    // Validate DID number belongs to user
    const didNumber = await db
      .select()
      .from(didNumbers)
      .where(and(eq(didNumbers.id, didNumberId), eq(didNumbers.userId, userId)))
      .limit(1);

    if (!didNumber.length) {
      return res.status(400).json({ error: "Invalid DID number" });
    }

    // Create SMS record
    const smsData = insertSmsMessageSchema.parse({
      userId,
      didNumberId,
      direction: "outbound",
      fromNumber,
      toNumber,
      message,
      status: "sent",
      cost: Math.ceil(message.length / 160) * 5, // 5 cents per SMS segment
      messageId: `sms_${Date.now()}`
    });

    const [smsRecord] = await db
      .insert(smsMessages)
      .values(smsData)
      .returning();

    // Simulate delivery confirmation
    setTimeout(async () => {
      await db
        .update(smsMessages)
        .set({ 
          status: "delivered",
          deliveredAt: new Date(),
        })
        .where(eq(smsMessages.id, smsRecord.id));
    }, 1000);

    res.status(201).json({
      messageId: smsRecord.messageId,
      status: "sent",
      message: "SMS sent successfully"
    });
  } catch (error) {
    console.error("Send SMS error:", error);
    res.status(500).json({ error: "Failed to send SMS" });
  }
});

// Get call history
router.get("/calls", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { limit = 50, offset = 0 } = req.query;

    const calls = await db
      .select({
        id: callLogs.id,
        direction: callLogs.direction,
        fromNumber: callLogs.fromNumber,
        toNumber: callLogs.toNumber,
        duration: callLogs.duration,
        status: callLogs.status,
        cost: callLogs.cost,
        startTime: callLogs.startTime,
        endTime: callLogs.endTime,
        didNumber: didNumbers.phoneNumber,
      })
      .from(callLogs)
      .leftJoin(didNumbers, eq(callLogs.didNumberId, didNumbers.id))
      .where(eq(callLogs.userId, userId))
      .orderBy(desc(callLogs.startTime))
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    res.json(calls);
  } catch (error) {
    console.error("Get call history error:", error);
    res.status(500).json({ error: "Failed to fetch call history" });
  }
});

// Get SMS history
router.get("/sms", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { limit = 50, offset = 0 } = req.query;

    const messages = await db
      .select({
        id: smsMessages.id,
        direction: smsMessages.direction,
        fromNumber: smsMessages.fromNumber,
        toNumber: smsMessages.toNumber,
        message: smsMessages.message,
        status: smsMessages.status,
        cost: smsMessages.cost,
        sentAt: smsMessages.sentAt,
        deliveredAt: smsMessages.deliveredAt,
        didNumber: didNumbers.phoneNumber,
      })
      .from(smsMessages)
      .leftJoin(didNumbers, eq(smsMessages.didNumberId, didNumbers.id))
      .where(eq(smsMessages.userId, userId))
      .orderBy(desc(smsMessages.sentAt))
      .limit(parseInt(limit))
      .offset(parseInt(offset));

    res.json(messages);
  } catch (error) {
    console.error("Get SMS history error:", error);
    res.status(500).json({ error: "Failed to fetch SMS history" });
  }
});

// Asterisk configuration management
router.get("/asterisk/config", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const configs = await db
      .select()
      .from(asteriskConfigs)
      .where(eq(asteriskConfigs.userId, userId))
      .orderBy(desc(asteriskConfigs.createdAt));

    res.json(configs);
  } catch (error) {
    console.error("Get Asterisk config error:", error);
    res.status(500).json({ error: "Failed to fetch Asterisk configuration" });
  }
});

router.post("/asterisk/config", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const configData = insertAsteriskConfigSchema.parse({
      userId,
      ...req.body
    });

    const [created] = await db
      .insert(asteriskConfigs)
      .values(configData)
      .returning();

    res.status(201).json(created);
  } catch (error) {
    console.error("Create Asterisk config error:", error);
    res.status(500).json({ error: "Failed to create Asterisk configuration" });
  }
});

// DIDx account information
router.get("/account", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    if (!didxAPI) {
      return res.json({
        balance: 5000, // $50.00 in cents
        currency: "USD",
        status: "demo_mode"
      });
    }

    const balance = await didxAPI.getAccountBalance();
    res.json(balance);
  } catch (error) {
    console.error("Get account info error:", error);
    res.status(500).json({ error: "Failed to fetch account information" });
  }
});

export default router;