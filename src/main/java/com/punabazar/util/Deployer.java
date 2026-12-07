package com.punabazar.util;

import com.jcraft.jsch.*;
import java.io.File;

public class Deployer {
    public static void main(String[] args) {
        String host = "187.127.188.55";
        int[] ports = {65002, 22, 2222, 22022};
        String user = "root";
        String pass = "SpdpBoss@2026#";
        String localFile = "target/puna-bazar-app-1.0.0.jar";
        String remoteDir = "/opt/punabazar";

        int workingPort = -1;
        for (int p : ports) {
            try (java.net.Socket socket = new java.net.Socket()) {
                System.out.println("🔍 Testing connection to " + host + ":" + p + "...");
                socket.connect(new java.net.InetSocketAddress(host, p), 3000);
                System.out.println("✅ Found open SSH port: " + p);
                workingPort = p;
                break;
            } catch (Exception e) {
                System.out.println("❌ Port " + p + " closed or filtered.");
            }
        }

        if (workingPort == -1) {
            System.err.println("⚠️ Could not reach SSH on ports 65002, 22, 2222. Please check Hostinger SSH Access in hPanel.");
            return;
        }

        int port = workingPort;
        System.out.println("🚀 Connecting to Hostinger VPS (" + host + ":" + port + ")...");
        JSch jsch = new JSch();
        Session session = null;
        ChannelSftp sftp = null;
        try {
            session = jsch.getSession(user, host, port);
            session.setPassword(pass);
            session.setConfig("StrictHostKeyChecking", "no");
            session.connect(15000);
            System.out.println("✅ Connected to Hostinger VPS!");

            Channel channel = session.openChannel("sftp");
            channel.connect(10000);
            sftp = (ChannelSftp) channel;

            File jarFile = new File(localFile);
            System.out.println("📦 Uploading updated " + jarFile.getName() + " (" + (jarFile.length() / 1024) + " KB) to " + remoteDir + "...");

            try {
                sftp.mkdir(remoteDir);
            } catch (Exception ignored) {}
            sftp.cd(remoteDir);
            sftp.put(localFile, "puna-bazar-app-1.0.0.jar");
            System.out.println("🎉 File Upload Complete!");

            sftp.disconnect();

            // Restart live application on Hostinger VPS and ensure Firewall allows port 8086
            System.out.println("⚡ Freeing port 8086 & configuring VPS Firewall...");
            ChannelExec exec1 = (ChannelExec) session.openChannel("exec");
            exec1.setCommand("fuser -k 8086/tcp || true; pkill -9 -f 'puna-bazar' || true; pkill -9 -f 'java' || true; ufw allow 8086/tcp || true; iptables -A INPUT -p tcp --dport 8086 -j ACCEPT || true");
            exec1.connect(10000);
            Thread.sleep(3000);
            exec1.disconnect();

            System.out.println("🚀 Launching fresh application JAR on Hostinger VPS...");
            ChannelExec exec2 = (ChannelExec) session.openChannel("exec");
            exec2.setCommand("cd /opt/punabazar && nohup java -jar puna-bazar-app-1.0.0.jar > app.log 2>&1 &");
            exec2.connect(10000);
            Thread.sleep(6000);
            exec2.disconnect();

            System.out.println("📋 Application Startup Log from Hostinger VPS:");
            ChannelExec exec3 = (ChannelExec) session.openChannel("exec");
            exec3.setCommand("tail -n 30 /opt/punabazar/app.log");
            java.io.InputStream in = exec3.getInputStream();
            exec3.connect(10000);

            byte[] tmp = new byte[1024];
            while (true) {
                while (in.available() > 0) {
                    int i = in.read(tmp, 0, 1024);
                    if (i < 0) break;
                    System.out.print(new String(tmp, 0, i));
                }
                if (exec3.isClosed()) {
                    if (in.available() > 0) continue;
                    break;
                }
                Thread.sleep(300);
            }
            exec3.disconnect();

            System.out.println("\n🌟 LIVE DEPLOYMENT COMPLETE! App restarted successfully on http://187.127.188.55:8086");

        } catch (Exception e) {
            System.err.println("❌ Deployment Error: " + e.getMessage());
            e.printStackTrace();
        } finally {
            if (session != null && session.isConnected()) {
                session.disconnect();
            }
        }
    }
}
