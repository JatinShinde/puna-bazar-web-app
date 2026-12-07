package com.punabazar.util;

import com.jcraft.jsch.*;

public class CheckLog {
    public static void main(String[] args) throws Exception {
        JSch j = new JSch();
        Session s = j.getSession("root", "187.127.188.55", 22);
        s.setPassword("SpdpBoss@2026#");
        s.setConfig("StrictHostKeyChecking", "no");
        s.connect(10000);
        ChannelExec c = (ChannelExec) s.openChannel("exec");
        String cmd = (args != null && args.length > 0) ? String.join(" ", args) : "tail -n 80 /opt/punabazar/app.log";
        c.setCommand(cmd);
        java.io.InputStream in = c.getInputStream();
        c.setErrStream(System.err);
        c.connect(10000);
        byte[] b = new byte[4096];
        int r;
        while ((r = in.read(b)) > 0) {
            System.out.print(new String(b, 0, r));
        }
        c.disconnect();
        s.disconnect();
    }
}
