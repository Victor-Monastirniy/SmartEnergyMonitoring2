#include <Wire.h>
#include <INA226_WE.h>

#define I2C_ADDRESS 0x40

/*
 * Create the INA226 object. 
 * Default address is 0x40 (A0 and A1 grounded)
 */
INA226_WE ina226 = INA226_WE(I2C_ADDRESS);

void setup() {
  Serial.begin(9600);
  Wire.begin();

  if (!ina226.init()) {
    Serial.println("Failed to find INA226 chip. Check wiring!");
    while (1);
  }

  /*
   * Calibration Settings:
   * First param: Shunt resistor value in Ohms (e.g., 0.01)
   * Second param: Maximum expected current in Amps
   */
  ina226.setResistorRange(0.01, 20);
  ina226.setConversionTime(INA226_CONV_TIME_8244);
  ina226.setAverage(INA226_AVERAGE_16);
  ina226.waitUntilConversionCompleted(); 
  Serial.println("INA226 Initialized.");
}

void loop() {
  float shuntVoltage_mV = 0.0;
  float busVoltage_V = 0.0;
  float current_mA = 0.0;
  float power_mW = 0.0;

  ina226.readAndClearFlags();
  
  shuntVoltage_mV = ina226.getShuntVoltage_mV();
  busVoltage_V = ina226.getBusVoltage_V();
  shuntVoltage_mV = ina226.getShuntVoltage_mV();
  current_mA = ina226.getCurrent_mA();
  
  // Changed from getBusPower_mW() to getBusPower()
  power_mW = ina226.getBusPower(); 

  Serial.print("Bus Voltage:   "); Serial.print(busVoltage_V); Serial.println(" V");
  Serial.print("Shunt Voltage:   "); Serial.print(shuntVoltage_mV); Serial.println(" mV");
  Serial.print("Current:       "); Serial.print(current_mA); Serial.println(" mA");
  Serial.print("Power:         "); Serial.print(power_mW); Serial.println(" mW");
  Serial.println("-------------------------------");

  delay(1000);
}


// void loop() {
//   // Read the raw Shunt Voltage (Register 0x01)
//   // This is the purest data the chip can give us.
//   float shunt_mV = ina226.getShuntVoltage_mV();
//   float bus_V = ina226.getBusVoltage_V();

//   Serial.print("Bus Voltage: "); Serial.print(bus_V); Serial.print(" V | ");
//   Serial.print("Shunt Voltage: "); Serial.print(shunt_mV, 4); Serial.println(" mV");

//   // Manual Math: Current (A) = V_shunt (V) / R_shunt (Ohm)
//   // 0.01 is your R010 resistor
//   float calculated_mA = (shunt_mV / 0.01); 

//   Serial.print("Manual Current Calc: ");
//   Serial.print(calculated_mA);
//   Serial.println(" mA");
//   Serial.println("--------------------------------");

//   delay(500);
// }