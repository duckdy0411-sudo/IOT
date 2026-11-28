#include <WiFi.h>
#include <time.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

constexpr uint8_t NOISE_PIN=33, GREEN_PIN=27, YELLOW_PIN=14, RED_PIN=26, BUZZER_PIN=25;
constexpr uint32_t SAMPLE_MS=1000, SEND_MS=2000, REMOTE_LEASE_MS=20000;
const char* GROUP_ID="nhom-iot-demo-7381";
#ifndef AIR_NODE_ID
#define AIR_NODE_ID "N02"
#endif
const char* NODE_ID=AIR_NODE_ID;
// BEGIN GENERATED NOISE POLICY
// QCVN 26:2025/BNNMT demo base references. Generated from website/noise-policy.js.
float configuredLimitForHour(int hour){
  const int band=hour>=6&&hour<18?0:hour>=18&&hour<22?1:2;
  if(strcmp(NODE_ID,"N01")==0){const float limits[]={68,68,58};return limits[band];}
  if(strcmp(NODE_ID,"N02")==0){const float limits[]={55,50,45};return limits[band];}
  if(strcmp(NODE_ID,"N03")==0){const float limits[]={50,45,40};return limits[band];}
  if(strcmp(NODE_ID,"N04")==0){const float limits[]={50,45,40};return limits[band];}
  return 58;
}
bool validReferenceLimit(float value){
  if(strcmp(NODE_ID,"N01")==0)return value==68||value==58;
  if(strcmp(NODE_ID,"N02")==0)return value==55||value==50||value==45;
  if(strcmp(NODE_ID,"N03")==0)return value==50||value==45||value==40;
  if(strcmp(NODE_ID,"N04")==0)return value==50||value==45||value==40;
  return false;
}
// END GENERATED NOISE POLICY
class BoundedWiFiClient : public WiFiClient {
 public:
  int connect(const char* host, uint16_t port) override { return WiFiClient::connect(host,port,1000); }
};
BoundedWiFiClient transport;
PubSubClient mqtt(transport);
Adafruit_SSD1306 display(128,64,&Wire,-1);
String dataTopic, commandTopic, ackTopic;
float noise=30,remoteLimit=configuredLimitForHour(0);
bool webInput=false;
float webNoise=40;
bool oledReady=false,hasReading=false,hasRemote=false,muted=false;
uint8_t remoteLevel=0;
uint32_t remoteAt=0,muteAt=0,lastSample=0,lastSend=0,lastWifi=0,lastMqtt=0;
String recentIds[12],recentAcks[12];uint8_t recentIndex=0;
float localLimit(){
  const time_t now=time(nullptr);if(now<1700000000)return configuredLimitForHour(0);
  struct tm t{};localtime_r(&now,&t);return configuredLimitForHour(t.tm_hour);
}
bool remoteActive(){return hasRemote&&millis()-remoteAt<REMOTE_LEASE_MS;}
float activeLimit(){return remoteActive()?remoteLimit:localLimit();}
uint8_t appliedLevel(){
  if(!hasReading)return 0;if(remoteActive())return remoteLevel;
  const float limit=localLimit();return noise>limit?2:noise>=limit-5?1:0;
}
void acknowledge(const String& id,const char* status,const char* reason=""){
  JsonDocument d;d["node"]=NODE_ID;d["id"]=id;d["status"]=status;d["reason"]=reason;
  d["appliedLevel"]=appliedLevel();d["muted"]=muted;d["controlSource"]=remoteActive()?"middleware":"local";
  d["inputSource"]=webInput?"web":"potentiometer";d["noise"]=noise;
  String payload;serializeJson(d,payload);mqtt.publish(ackTopic.c_str(),payload.c_str());
  recentIds[recentIndex]=id;recentAcks[recentIndex]=payload;recentIndex=(recentIndex+1)%12;
  Serial.printf("ACK %s\n",payload.c_str());
}
void outputsTick();
void sendReading();
void readNoiseInput(){
  if(webInput)noise=webNoise;
  else {uint32_t total=0;for(int i=0;i<12;i++)total+=analogRead(NOISE_PIN);noise=30+(total/12.0f)*80/4095;}
  hasReading=true;
}
void onMessage(char* topic,byte* payload,unsigned int length){
  if(String(topic)!=commandTopic)return;
  JsonDocument d;if(deserializeJson(d,payload,length))return;
  const String id=d["id"]|"",action=d["action"]|"";
  const String target=d["node"]|NODE_ID;
  if(target!=NODE_ID)return;
  if(id.length()<1||id.length()>64)return;
  for(int i=0;i<12;i++)if(recentIds[i]==id){mqtt.publish(ackTopic.c_str(),recentAcks[i].c_str());return;}
  if(action=="set_alert"){
    if(!d["level"].is<int>()||!d["limit"].is<float>()){acknowledge(id,"rejected","invalid values");return;}
    const int level=d["level"];const float limit=d["limit"];
    if(level<0||level>2||!validReferenceLimit(limit)){acknowledge(id,"rejected","out of range");return;}
    remoteLevel=level;remoteLimit=limit;remoteAt=millis();hasRemote=true;
  }else if(action=="mute"){
    if(!d["seconds"].is<int>()||d["seconds"].as<int>()!=60){acknowledge(id,"rejected","only 60 seconds allowed");return;}
    muteAt=millis();muted=true;
  }else if(action=="unmute"){muted=false;}
  else if(action=="set_noise"){
    if(!d["noise"].is<float>()){acknowledge(id,"rejected","noise must be numeric");return;}
    const float value=d["noise"];
    if(!isfinite(value)||value<30||value>110){acknowledge(id,"rejected","noise range 30-110");return;}
    webInput=true;webNoise=value;hasRemote=false;readNoiseInput();
  }else if(action=="use_sensor"){webInput=false;hasRemote=false;readNoiseInput();}
  else {acknowledge(id,"rejected","unknown action");return;}
  outputsTick();
  acknowledge(id,"applied");
  if(action=="set_noise"||action=="use_sensor")sendReading();
}
void networkTick(){
  const uint32_t now=millis();
  if(WiFi.status()!=WL_CONNECTED){if(now-lastWifi>=10000){lastWifi=now;WiFi.begin("Wokwi-GUEST","",6);}return;}
  if(!mqtt.connected()){
    if(now-lastMqtt<3000)return;lastMqtt=now;
    const String id=String("noisewatch-")+NODE_ID+"-"+String((uint32_t)ESP.getEfuseMac(),HEX);
    if(mqtt.connect(id.c_str())){mqtt.subscribe(commandTopic.c_str());Serial.println("MQTT connected; command subscribed");}
  }else mqtt.loop();
}
void outputsTick(){
  const uint32_t now=millis();if(muted&&now-muteAt>=60000)muted=false;
  const uint8_t level=appliedLevel();
  digitalWrite(GREEN_PIN,hasReading&&level==0);digitalWrite(YELLOW_PIN,hasReading&&level==1);digitalWrite(RED_PIN,hasReading&&level==2);
  static uint8_t previous=255;static uint32_t cycleStart=0;
  if(level!=previous){previous=level;cycleStart=now;}
  const uint32_t period=level==2?350:1500;
  const uint16_t targetHz=hasReading&&level&&!muted&&(now-cycleStart)%period<150?(level==2?2400:1400):0;
  static uint16_t currentHz=0;
  if(targetHz!=currentHz){if(targetHz)tone(BUZZER_PIN,targetHz);else noTone(BUZZER_PIN);currentHz=targetHz;}
  // Report output changes immediately while connected, in addition to periodic telemetry.
  static uint8_t reportedLevel=255;static bool reportedMuted=false;
  if(hasReading&&mqtt.connected()&&(reportedLevel!=level||reportedMuted!=muted)){
    reportedLevel=level;reportedMuted=muted;sendReading();
  }
}
void screenTick(){
  if(!oledReady)return;
  display.clearDisplay();display.setTextSize(1);display.setTextColor(SSD1306_WHITE);display.setCursor(0,0);
  display.printf("NOISEWATCH %s\nOn: %.1f dB*\nMoc: %.0f dB\n",NODE_ID,noise,activeLimit());
  display.printf("%s\n",appliedLevel()==2?"DO: VUOT MOC":appliedLevel()==1?"VANG: GAN MOC":"XANH: BINH THUONG");
  display.printf("Coi: %s\n",muted?"TAT TAM 60s":"TU DONG");
  display.printf("Input: %s\n*Mo phong",webInput?"WEB":"BIEN TRO");display.display();
}
void sendReading(){
  if(!mqtt.connected())return;
  JsonDocument d;d["node"]=NODE_ID;d["noise"]=roundf(noise*10)/10;
  d["timestamp"]=millis();d["simulated"]=true;d["muted"]=muted;d["appliedLevel"]=appliedLevel();
  d["noiseLimit"]=activeLimit();d["controlSource"]=remoteActive()?"middleware":"local";d["timeSynced"]=time(nullptr)>1700000000;
  d["inputSource"]=webInput?"web":"potentiometer";
  char payload[512];serializeJson(d,payload,sizeof(payload));
  Serial.printf("%s %s\n",mqtt.publish(dataTopic.c_str(),payload)?"DATA":"PUBLISH FAILED",payload);
}
void setup(){
  setCpuFrequencyMhz(80);
  Serial.begin(115200);pinMode(GREEN_PIN,OUTPUT);pinMode(YELLOW_PIN,OUTPUT);pinMode(RED_PIN,OUTPUT);pinMode(BUZZER_PIN,OUTPUT);
  analogReadResolution(12);Wire.begin(21,22);oledReady=display.begin(SSD1306_SWITCHCAPVCC,0x3c);
  const String base=String("iot/")+GROUP_ID+"/airnoise/"+NODE_ID;dataTopic=base+"/data";commandTopic=base+"/command";ackTopic=base+"/ack";
  mqtt.setServer("broker.hivemq.com",1883);mqtt.setCallback(onMessage);mqtt.setBufferSize(1024);mqtt.setSocketTimeout(1);mqtt.setKeepAlive(120);
  WiFi.mode(WIFI_STA);WiFi.begin("Wokwi-GUEST","",6);
  configTime(7*3600,0,"pool.ntp.org","time.google.com");
}
void loop(){
  const uint32_t now=millis();
  // Sensor and outputs continue during outages; each connection attempt is bounded.
  if(!hasReading||now-lastSample>=SAMPLE_MS){lastSample=now;readNoiseInput();screenTick();}
  outputsTick();networkTick();
  if(now-lastSend>=SEND_MS){lastSend=now;sendReading();}delay(1);
}
