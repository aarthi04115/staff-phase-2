package com.marveltech.staff_backend.web;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {

    @GetMapping(value = "/", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> home() {
        String html = """
                <!DOCTYPE html>
                <html lang="en">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>STAFF Backend - MarvelTech Skills Platform</title>
                    <style>
                        * { box-sizing: border-box; }
                        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; margin: 0; padding: 0; background: #f4f6f8; color: #1a3a5c; }
                        .header { background: linear-gradient(135deg, #1a3a5c 0%, #2c5f8a 100%); color: white; padding: 32px 24px; text-align: center; }
                        .header h1 { margin: 0 0 8px 0; font-size: 28px; }
                        .header p { margin: 0; opacity: 0.9; font-size: 16px; }
                        .container { max-width: 900px; margin: 32px auto; padding: 0 16px; }
                        .card { background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); padding: 24px; margin-bottom: 20px; }
                        .card h2 { margin-top: 0; font-size: 18px; color: #1a3a5c; border-bottom: 2px solid #2c5f8a; padding-bottom: 8px; }
                        .endpoint { font-family: 'Courier New', monospace; font-size: 13px; padding: 4px 8px; background: #f0f4f8; border-radius: 4px; color: #1a3a5c; }
                        .method { font-weight: bold; color: #2c5f8a; }
                        table { width: 100%; border-collapse: collapse; font-size: 14px; }
                        th { text-align: left; padding: 10px 8px; background: #1a3a5c; color: white; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
                        td { padding: 8px; border-bottom: 1px solid #e8eef3; }
                        tr:hover { background: #f4f6f8; }
                        .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: bold; text-transform: uppercase; }
                        .badge-admin { background: #d9534f; color: white; }
                        .badge-manager { background: #f0ad4e; color: white; }
                        .badge-employee { background: #5cb85c; color: white; }
                        .code { font-family: 'Courier New', monospace; font-size: 13px; background: #f0f4f8; padding: 2px 6px; border-radius: 4px; }
                        .footer { text-align: center; padding: 32px; color: #666; font-size: 13px; border-top: 1px solid #e8eef3; margin-top: 40px; }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>\ud83e\uddc9 STAFF Backend</h1>
                        <p>MarvelTech Skills, Talent, Allocation &amp; Forecasting Platform</p>
                    </div>
                    <div class="container">
                        <div class="card">
                            <h2>API Endpoints</h2>
                            <table>
                                <thead>
                                    <tr><th>Method</th><th>Endpoint</th><th>Roles</th><th>Description</th></tr>
                                </thead>
                                <tbody>
                                    <tr><td><span class="method">GET</span></td><td><span class="endpoint">/api/dashboard/summary</span></td><td><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>Workforce-wide dashboard counts</td></tr>
                                    <tr><td><span class="method">GET</span></td><td><span class="endpoint">/api/employees?size=5</span></td><td><span class="badge badge-employee">employee</span><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>List employees (paginated)</td></tr>
                                    <tr><td><span class="method">GET</span></td><td><span class="endpoint">/api/skills?size=50</span></td><td><span class="badge badge-employee">employee</span><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>Skill taxonomy</td></tr>
                                    <tr><td><span class="method">GET</span></td><td><span class="endpoint">/api/opportunities</span></td><td><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>Open opportunities</td></tr>
                                    <tr><td><span class="method">POST</span></td><td><span class="endpoint">/api/opportunities/{id}/match</span></td><td><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>Match employees to opportunity</td></tr>
                                    <tr><td><span class="method">GET</span></td><td><span class="endpoint">/api/dashboard/skill-matrix?departmentId=1</span></td><td><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>Skill matrix by department</td></tr>
                                    <tr><td><span class="method">GET</span></td><td><span class="endpoint">/api/projects</span></td><td><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>Projects with skills & members</td></tr>
                                    <tr><td><span class="method">GET</span></td><td><span class="endpoint">/api/salaries?employeeId=1</span></td><td><span class="badge badge-manager">manager</span><span class="badge badge-admin">admin</span></td><td>Employee salary history</td></tr>
                                </tbody>
                            </table>
                        </div>
                        <div class="card">
                            <h2>Authentication</h2>
                            <p>All <span class="endpoint">/api/**</span> endpoints require HTTP Basic Authentication.</p>
                            <p>Demo credentials:</p>
                            <table>
                                <tr><th>Username</th><th>Password</th><th>Role</th><th>Access</th></tr>
                                <tr><td><code>admin</code></td><td><code>admin</code></td><td><span class="badge badge-admin">ADMIN</span></td><td>Full access</td></tr>
                                <tr><td><code>manager</code></td><td><code>manager</code></td><td><span class="badge badge-manager">MANAGER</span></td><td>Read all + write validations/opps/projects/salaries</td></tr>
                                <tr><td><code>employee</code></td><td><code>employee</code></td><td><span class="badge badge-employee">EMPLOYEE</span></td><td>Personal dashboard, own skills and assessments</td></tr>
                            </table>
                            <p class="code">curl -u admin:admin http://localhost:8082/api/dashboard/summary</p>
                        </div>
                        <div class="card">
                            <h2>Dataset</h2>
                            <ul>
                                <li>300,029 employees</li>
                                <li>14 departments</li>
                                <li>40 skills across 5 categories</li>
                                <li>3 open opportunities</li>
                                <li>2,515 pending skill validations</li>
                                <li>1 demand forecast</li>
                            </ul>
                        </div>
                    </div>
                    <div class="footer">
                        STAFF Backend v0.0.1-SNAPSHOT &bull; Spring Boot 4.1.2 &bull; Java 21 &bull; MySQL 8 &bull; Flyway migrations
                    </div>
                </body>
                </html>
                """;
        return ResponseEntity.ok().contentType(MediaType.TEXT_HTML).body(html);
    }
}
