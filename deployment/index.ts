import * as aws from "@pulumi/aws";
import * as awsx from "@pulumi/awsx";
import * as pulumi from "@pulumi/pulumi";

// Spring Boot Apps port
const port = 8098;

// Create an ApplicationLoadBalancer with a listener and a TargetGroup to route requests to the container.
// The TargetGroup HealthCheck needs to be configured, otherwise our Spring Boot Containers will be restarted
// every time, since the TargetGroup HealthChecks Status always goes to unhealthy
const alb = new awsx.lb.ApplicationLoadBalancer("fargateAlb", {
    defaultTargetGroup: {
        port: port,
        protocol: "HTTP",
        healthCheck: {
            // Use the default spring-boot-actuator health endpoint
            path: "/actuator/health"
        }
    },
    listener: { port: port, protocol: "HTTP" }
});

// awsx 3 no longer creates a cluster, without one the service falls back to the (non existing) "default" cluster
const cluster = new aws.ecs.Cluster("microservice-api-spring-boot");

// Define Container image published to the GitHub Container Registry
const service = new awsx.ecs.FargateService("microservice-api-spring-boot", {
    cluster: cluster.arn,
    taskDefinitionArgs: {
        containers: {
            microservice_api_spring_boot: {
                name: "microservice_api_spring_boot",
                image: "ghcr.io/jonashackt/microservice-api-spring-boot:latest",
                memory: 768,
                portMappings: [{ containerPort: port, targetGroup: alb.defaultTargetGroup }]
            },
        },
    },
    desiredCount: 2,
    // The default VPC only has public subnets, the tasks need a public IP to pull the image from ghcr.io
    assignPublicIp: true,
    forceNewDeployment: true
});

// Export the URL so we can easily access it.
// Since Pulumi uses Input and Output as a kind of Promise, we can't directly access the URL as a String
// see https://www.pulumi.com/docs/intro/concepts/inputs-outputs/#outputs-and-strings
export const apiUrl = pulumi.concat("http://", alb.loadBalancer.dnsName, ":", port)