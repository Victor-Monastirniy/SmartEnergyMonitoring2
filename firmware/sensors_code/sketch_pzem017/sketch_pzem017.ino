#include <ModbusMaster.h>

ModbusMaster node;

void setup() {
  Serial.begin(9600);
  
  // MAX13487 is automatic, so we just start the hardware serial
  // PZEM-017 MUST have 2 stop bits (SERIAL_8N2)
  Serial1.begin(9600, SERIAL_8N2); 

  // Address 0 talks to any PZEM-017 regardless of its ID
  node.begin(0, Serial1);
  
  Serial.println("MAX13487 Auto-Flow Enabled. Reading PZEM...");

  uint8_t result = node.writeSingleRegister(0x0003, 0x0001);

  if (result == node.ku8MBSuccess) {
    Serial.println("Success! PZEM is now configured for a 50A shunt.");
  } else {
    Serial.print("Failed. Error: ");
    Serial.println(result, HEX);
  }
}

void loop() {
  // Request 6 registers from the PZEM
  uint8_t result = node.readInputRegisters(0x0000, 6);
  Serial.print("Result: "); Serial.println(result, HEX);
  // Check if the result is 0x00 (E0)
  if (result == 0x00) { 
    // SUCCESS: The PZEM responded with data!
    
    // Voltage is in register 0 (0.01V resolution)
    float voltage = node.getResponseBuffer(0x00) / 100.0;
    
    // Current is in register 1 (0.01A resolution)
    float current = node.getResponseBuffer(0x01) / 100.0;
    
    // Power is 32-bit (Registers 2 and 3)
    uint32_t power_raw = ((uint32_t)node.getResponseBuffer(0x03) << 16) | node.getResponseBuffer(0x02);
    float power = power_raw / 10.0;
    
    // Energy is 32-bit (Registers 4 and 5)
    uint32_t energy = ((uint32_t)node.getResponseBuffer(0x05) << 16) | node.getResponseBuffer(0x04);

    // Print the actual values to the console
    Serial.println("--- PZEM-017 MEASUREMENTS ---");
    Serial.print("Voltage: "); Serial.print(voltage); Serial.println(" V");
    Serial.print("Current: "); Serial.print(current); Serial.println(" A");
    Serial.print("Power:   "); Serial.print(power);   Serial.println(" W");
    Serial.print("Energy:  "); Serial.print(energy);  Serial.println(" Wh");
    Serial.println("-----------------------------");
    
  } else {
    // ONLY print this if the code is NOT 0 (E0)
    Serial.print("Actual Error Code: 0x"); 
    Serial.println(result, HEX);
  }

  delay(2000); // Wait 2 seconds for the next reading
}